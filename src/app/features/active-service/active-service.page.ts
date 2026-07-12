import { CurrencyPipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, effect, inject, NgZone, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { SERVICE_STATUS_LABELS } from '../../core/constants/catalog.constants';
import {
  ServiceMessage,
  ServiceRequest,
  ServiceStatus,
} from '../../core/models/domain.models';
import {
  ExperienceStop,
  ExperiencesApiService,
} from '../../core/services/experiences-api.service';
import { GuideLiveLocationService } from '../../core/services/guide-live-location.service';
import { MapRoutingService } from '../../core/services/map-routing.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { ServicesApiService } from '../../core/services/services-api.service';
import {
  MapCanvasComponent,
  MapLatLng,
  MapMarker,
  MapStop,
} from '../../shared/components/map-canvas/map-canvas.component';

interface PrimaryAction {
  id: string;
  label: string;
  hint: string;
}

/** Lectura puntual del GPS del socio para la verificacion de llegada. */
interface GpsSample {
  latitude: number;
  longitude: number;
  accuracy: number;
}

/** Estados en los que el guia opera el servicio y publica su ubicacion. */
const ACTIVE_STATUSES: ServiceStatus[] = [
  'accepted',
  'guide_on_way',
  'meeting_point',
  'in_progress',
];

/**
 * Operacion diaria del socio: el servicio activo con una unica accion
 * principal contextual (en camino → llegue → iniciar → completar) y
 * cancelacion con motivo. Publica la ubicacion en vivo mientras opera.
 */
@Component({
  selector: 'app-active-service',
  templateUrl: './active-service.page.html',
  styleUrls: ['./active-service.page.scss'],
  imports: [
    CurrencyPipe,
    DecimalPipe,
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonTextarea,
    IonTitle,
    IonToolbar,
    MapCanvasComponent,
    NgFor,
    NgIf,
  ],
})
export class ActiveServicePage implements OnDestroy {
  readonly labels = SERVICE_STATUS_LABELS;

  service: ServiceRequest | null = null;
  loading = false;
  errorMessage = '';
  actionLoading = '';
  cancelOpen = false;
  cancelReason = '';

  /* Verificacion de llegada: PIN del turista + GPS del socio. */
  arrivalOpen = false;
  arrivalCode = '';
  arrivalError = '';
  verifying = false;
  gps: GpsSample | null = null;
  gpsLoading = false;
  gpsError = '';

  /** Reproduce la transicion de la tarjeta al cambiar de estado. */
  stateAnim = true;

  /* Mapa operativo: mi posicion, punto de encuentro y ruta estimada. */
  mapMarkers: MapMarker[] = [];
  mapRoute: MapLatLng[] | null = null;
  mapMeeting: MapLatLng | null = null;
  mapCenter: MapLatLng | null = null;
  mapStops: MapStop[] = [];
  /** Distancia (km) y ETA (min) de la ruta estimada hacia el punto. */
  routeDistanceKm: number | null = null;
  routeEtaMin: number | null = null;

  /* Ruta de la experiencia: el socio marca la parada actual en vivo. */
  routeStops: ExperienceStop[] = [];
  stopUpdating = 0;
  private loadedExperienceId?: string;

  /* Mensajes rapidos: catalogo cerrado del guia + historial en vivo. */
  messages: ServiceMessage[] = [];
  sendingCode = '';
  readonly quickReplies = [
    { code: 'guide_on_my_way', label: 'Voy en camino' },
    { code: 'guide_nearby', label: 'Estoy cerca' },
    { code: 'guide_at_point', label: 'Estoy en el punto' },
    { code: 'guide_delayed_5', label: 'Me retraso 5 minutos' },
    { code: 'guide_cannot_find', label: 'No encuentro al turista' },
  ];

  private readonly servicesApi = inject(ServicesApiService);
  private readonly experiencesApi = inject(ExperiencesApiService);
  private readonly realtime = inject(RealtimeService);
  private readonly liveLocation = inject(GuideLiveLocationService);
  private readonly routing = inject(MapRoutingService);
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);

  private pollTimer?: ReturnType<typeof setInterval>;
  private realtimeSub?: Subscription;
  private messageSub?: Subscription;
  private joinedServiceId?: string;
  /** Origen de la ultima ruta calculada: evita pedir OSRM en cada lectura GPS. */
  private lastRouteOrigin: MapLatLng | null = null;
  private buildingRoute = false;

  constructor() {
    // El GPS en vivo mueve el marcador y recalcula la ruta cuando avanza.
    effect(() => {
      const position = this.liveLocation.position();

      if (position && this.service) {
        this.updateOperationalMap();
      }
    });
  }

  ionViewWillEnter(): void {
    this.load();
    this.startPolling();
    this.startRealtime();
  }

  ionViewWillLeave(): void {
    this.teardown();
  }

  ngOnDestroy(): void {
    this.teardown();
  }

  load(silent = false): void {
    if (!silent) {
      this.loading = true;
    }

    this.errorMessage = '';

    // El servicio activo es el mas reciente en un estado operativo.
    this.servicesApi.listMine(undefined, 1, 50).subscribe({
      next: (response) => {
        this.loading = false;
        const active = response.items.find((item) => ACTIVE_STATUSES.includes(item.status));
        this.setService(active ?? null);
      },
      error: () => {
        this.loading = false;

        if (!silent) {
          this.errorMessage = 'No pudimos cargar tu servicio activo.';
        }
      },
    });
  }

  /** Siguiente paso del servicio como boton grande unico, estilo Uber. */
  primaryAction(): PrimaryAction | null {
    const map: Partial<Record<ServiceStatus, PrimaryAction>> = {
      accepted: {
        id: 'on-way',
        label: 'Voy en camino',
        hint: 'Avisale al turista que ya saliste hacia el punto de encuentro.',
      },
      guide_on_way: {
        id: 'verify-arrival',
        label: 'Llegué al punto',
        hint: 'Para iniciar el recorrido primero verifica tu llegada con tu GPS y el PIN que tiene el turista.',
      },
      meeting_point: {
        id: 'start',
        label: 'Iniciar recorrido',
        hint: 'Llegada verificada. Con el turista contigo, inicia el servicio.',
      },
      in_progress: {
        id: 'complete',
        label: 'Completar servicio',
        hint: 'Finaliza cuando termine el recorrido.',
      },
    };

    return this.service ? (map[this.service.status] ?? null) : null;
  }

  runPrimary(): void {
    const action = this.primaryAction();
    const service = this.service;

    if (!action || !service) {
      return;
    }

    // "Llegue al punto" ya no es directo: abre el paso de verificacion.
    if (action.id === 'verify-arrival') {
      this.openArrival();
      return;
    }

    const calls: Record<string, () => Observable<ServiceRequest>> = {
      'on-way': () => this.servicesApi.markOnWay(service.id),
      start: () => this.servicesApi.start(service.id),
      complete: () => this.servicesApi.complete(service.id),
    };

    this.runAction(action.id, calls[action.id]);
  }

  /* ─── Verificacion de llegada (GPS + PIN) ─── */

  openArrival(): void {
    this.arrivalOpen = true;
    this.arrivalError = '';
    this.arrivalCode = '';
    this.captureGps();
  }

  closeArrival(): void {
    this.arrivalOpen = false;
    this.arrivalError = '';
    this.verifying = false;
  }

  /** Lectura puntual del GPS con reintento manual si la senal es mala. */
  captureGps(): void {
    this.gpsError = '';

    if (!navigator.geolocation) {
      this.gps = null;
      this.gpsError = 'Este dispositivo no permite leer tu ubicación.';
      return;
    }

    this.gpsLoading = true;

    navigator.geolocation.getCurrentPosition(
      (position) =>
        this.zone.run(() => {
          this.gpsLoading = false;
          this.gps = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: Math.round(position.coords.accuracy ?? 0),
          };
        }),
      () =>
        this.zone.run(() => {
          this.gpsLoading = false;
          this.gps = null;
          this.gpsError = 'No pudimos leer tu ubicación. Activa el GPS y reintenta.';
        }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }

  /** Distancia aproximada (m) del socio al punto de encuentro. */
  distanceToMeeting(): number | null {
    const service = this.service;

    if (
      !this.gps ||
      !service ||
      service.meetingLatitude === null ||
      service.meetingLatitude === undefined ||
      service.meetingLongitude === null ||
      service.meetingLongitude === undefined
    ) {
      return null;
    }

    return this.distanceMeters(
      this.gps.latitude,
      this.gps.longitude,
      service.meetingLatitude,
      service.meetingLongitude,
    );
  }

  confirmArrival(): void {
    const service = this.service;

    if (!service || this.verifying) {
      return;
    }

    if (!/^\d{4}$/.test(this.arrivalCode)) {
      this.arrivalError = 'El PIN tiene 4 dígitos. Pídeselo al turista.';
      return;
    }

    this.verifying = true;
    this.arrivalError = '';

    this.servicesApi
      .verifyArrival(service.id, {
        code: this.arrivalCode,
        latitude: this.gps?.latitude,
        longitude: this.gps?.longitude,
        accuracy: this.gps?.accuracy,
      })
      .subscribe({
        next: (updated) => {
          this.verifying = false;
          this.arrivalOpen = false;
          this.arrivalCode = '';
          this.setService(updated);
        },
        error: (error: unknown) => {
          this.verifying = false;
          this.arrivalError = this.arrivalErrorMessage(error);
        },
      });
  }

  canCancel(): boolean {
    return !!this.service && ['accepted', 'guide_on_way', 'meeting_point'].includes(this.service.status);
  }

  confirmCancel(): void {
    if (this.cancelReason.trim().length < 5) {
      this.errorMessage = 'Escribe el motivo de la cancelación (mínimo 5 caracteres).';
      return;
    }

    const service = this.service;

    if (!service) {
      return;
    }

    this.runAction('cancel', () =>
      this.servicesApi.cancel(service.id, this.cancelReason.trim()),
    );
  }

  /* ─── Mensajes rapidos ─── */

  /** Chips visibles mientras el servicio esta operativo. */
  canMessage(service: ServiceRequest): boolean {
    return ACTIVE_STATUSES.includes(service.status);
  }

  sendQuick(code: string): void {
    const service = this.service;

    if (!service || this.sendingCode) {
      return;
    }

    this.sendingCode = code;

    this.servicesApi.sendQuickMessage(service.id, code).subscribe({
      next: (message) => {
        this.sendingCode = '';
        this.pushMessage(message);
      },
      error: () => {
        this.sendingCode = '';
        this.errorMessage = 'No pudimos enviar el mensaje. Intenta de nuevo.';
      },
    });
  }

  private loadMessages(service: ServiceRequest | null): void {
    if (!service || !this.canMessage(service)) {
      this.messages = [];
      return;
    }

    this.servicesApi.listMessages(service.id).subscribe({
      next: (messages) => (this.messages = messages),
      error: () => undefined,
    });
  }

  /** Agrega sin duplicar: el propio envio tambien llega por socket. */
  private pushMessage(message: ServiceMessage): void {
    if (!this.messages.some((item) => item.id === message.id)) {
      this.messages = [...this.messages, message];
    }
  }

  /* ─── Ruta de la experiencia (paradas) ─── */

  /** El socio marca en que parada va; el turista lo ve en vivo. */
  markStop(stop: ExperienceStop): void {
    const service = this.service;

    if (
      !service ||
      service.status !== 'in_progress' ||
      this.stopUpdating ||
      service.currentStopOrder === stop.order
    ) {
      return;
    }

    this.stopUpdating = stop.order;

    this.servicesApi.setCurrentStop(service.id, stop.order).subscribe({
      next: (updated) => {
        this.stopUpdating = 0;
        this.setService(updated);
      },
      error: () => {
        this.stopUpdating = 0;
        this.errorMessage = 'No pudimos actualizar la parada actual.';
      },
    });
  }

  /** Progreso legible de la ruta ("Parada 2 de 5"). */
  routeProgressLabel(service: ServiceRequest): string {
    const current = service.currentStopOrder;

    if (!current) {
      return `${this.routeStops.length} paradas`;
    }

    return `Parada ${current} de ${this.routeStops.length}`;
  }

  /** Carga la ruta una vez por experiencia reservada. */
  private ensureRouteLoaded(service: ServiceRequest | null): void {
    if (!service?.experienceId) {
      this.routeStops = [];
      this.loadedExperienceId = undefined;
      return;
    }

    if (this.loadedExperienceId === service.experienceId) {
      return;
    }

    this.loadedExperienceId = service.experienceId;
    this.experiencesApi.getById(service.experienceId).subscribe({
      next: (experience) => {
        this.routeStops = experience.stops ?? [];
        this.updateOperationalMap();
      },
      error: () => {
        this.routeStops = [];
      },
    });
  }

  /* ─── Mapa operativo ─── */

  /** El mapa aparece cuando hay algo que dibujar: GPS, punto o ruta. */
  showMap(service: ServiceRequest): boolean {
    return (
      ACTIVE_STATUSES.includes(service.status) &&
      (this.hasMeetingCoords(service) ||
        this.liveLocation.position() !== null ||
        (service.status === 'in_progress' && this.routeStops.length > 0))
    );
  }

  /** La navegacion externa aplica mientras me dirijo al punto. */
  canNavigate(service: ServiceRequest): boolean {
    return (
      this.hasMeetingCoords(service) &&
      (service.status === 'accepted' || service.status === 'guide_on_way')
    );
  }

  /** Distancia legible de la ruta: metros cortos o km con decimal. */
  distanceLabel(): string | null {
    if (this.routeDistanceKm === null) {
      return null;
    }

    const meters = this.routeDistanceKm * 1000;

    return meters < 1000
      ? `${Math.round(meters)} m`
      : `${this.routeDistanceKm.toFixed(1)} km`;
  }

  openGoogleMaps(): void {
    const target = this.meetingLatLng(this.service);

    if (target) {
      window.open(
        `https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lng}&travelmode=driving`,
        '_blank',
      );
    }
  }

  openWaze(): void {
    const target = this.meetingLatLng(this.service);

    if (target) {
      window.open(
        `https://waze.com/ul?ll=${target.lat},${target.lng}&navigate=yes`,
        '_blank',
      );
    }
  }

  /* ─── Desglose del precio (sin pagos digitales en esta fase) ─── */

  /** Tarifa por hora derivada del estimado (solo modo por hora). */
  hourlyRate(service: ServiceRequest): number | null {
    if (service.pricingMode !== 'hourly' || !service.estimatedDurationHours) {
      return null;
    }

    return service.estimatedPrice / service.estimatedDurationHours;
  }

  pricingLabel(service: ServiceRequest): string {
    return service.pricingMode === 'hourly' ? 'Por hora' : 'Por ruta';
  }

  statusHeadline(status: ServiceStatus): string {
    const copy: Partial<Record<ServiceStatus, string>> = {
      accepted: 'Aceptaste el servicio',
      guide_on_way: 'Vas en camino',
      meeting_point: 'Estás en el punto de encuentro',
      in_progress: 'Recorrido en curso',
    };

    return copy[status] ?? this.labels[status];
  }

  goHome(): void {
    void this.router.navigate(['/home']);
  }

  private setService(service: ServiceRequest | null): void {
    const statusChanged = !!service && service.status !== this.service?.status;
    this.service = service;

    if (service) {
      this.ensureJoined(service.id);
    }

    if (statusChanged) {
      this.replayStateAnim();
      // El socket trae los mensajes nuevos; el cambio de estado refresca
      // el historial como respaldo.
      this.loadMessages(service);
    }

    this.syncTracking();
    this.ensureRouteLoaded(service);
    this.updateOperationalMap();
  }

  /**
   * Redibuja el mapa operativo: mi posicion (marcador con pulso), el punto
   * de encuentro y la ruta estimada con distancia/ETA mientras me dirijo
   * al punto. La ruta solo se recalcula si me movi lo suficiente.
   */
  private updateOperationalMap(): void {
    const service = this.service;
    const position = this.liveLocation.position();

    if (!service || !ACTIVE_STATUSES.includes(service.status)) {
      this.mapMarkers = [];
      this.mapRoute = null;
      this.mapMeeting = null;
      this.mapStops = [];
      this.routeDistanceKm = null;
      this.routeEtaMin = null;
      this.lastRouteOrigin = null;
      return;
    }

    const meeting = this.meetingLatLng(service);
    this.mapMeeting = meeting;

    // Durante el recorrido el mapa muestra la ruta de la experiencia.
    this.mapStops =
      service.status === 'in_progress'
        ? this.routeStops.map((stop) => ({
            lat: stop.latitude,
            lng: stop.longitude,
            label: String(stop.order),
            current: stop.order === service.currentStopOrder,
          }))
        : [];

    const origin: MapLatLng | null = position
      ? { lat: position.latitude, lng: position.longitude }
      : null;

    this.mapMarkers = origin ? [{ ...origin, kind: 'active' }] : [];
    this.mapCenter = origin ?? meeting;

    // La ruta y el ETA solo importan mientras me dirijo al punto.
    const heading = service.status === 'accepted' || service.status === 'guide_on_way';

    if (!heading || !origin || !meeting) {
      this.mapRoute = null;
      this.routeDistanceKm = null;
      this.routeEtaMin = null;
      this.lastRouteOrigin = null;
      return;
    }

    const movedMeters = this.lastRouteOrigin
      ? this.distanceMeters(origin.lat, origin.lng, this.lastRouteOrigin.lat, this.lastRouteOrigin.lng)
      : Number.POSITIVE_INFINITY;

    if (movedMeters < 60 || this.buildingRoute) {
      return;
    }

    this.buildingRoute = true;
    this.lastRouteOrigin = origin;

    void this.routing
      .buildRouteToPoint(origin, meeting)
      .then((route) =>
        this.zone.run(() => {
          this.mapRoute = route.points;
          this.routeDistanceKm = route.distanceKm;
          this.routeEtaMin = Math.max(1, Math.round(route.durationMin));
        }),
      )
      .finally(() => (this.buildingRoute = false));
  }

  private hasMeetingCoords(service: ServiceRequest): boolean {
    return this.meetingLatLng(service) !== null;
  }

  private meetingLatLng(service: ServiceRequest | null): MapLatLng | null {
    if (
      !service ||
      service.meetingLatitude === null ||
      service.meetingLatitude === undefined ||
      service.meetingLongitude === null ||
      service.meetingLongitude === undefined
    ) {
      return null;
    }

    return { lat: service.meetingLatitude, lng: service.meetingLongitude };
  }

  /** Traduce los errores del backend a mensajes accionables para el socio. */
  private arrivalErrorMessage(error: unknown): string {
    const message =
      error instanceof HttpErrorResponse ? String(error.error?.message ?? '') : '';

    if (message.includes('Invalid arrival code')) {
      return 'El PIN no coincide. Pídele al turista el código que ve en su app y reintenta.';
    }

    if (message.includes('too far')) {
      return 'Aún estás lejos del punto de encuentro. Acércate más y reintenta.';
    }

    if (message.includes('accuracy')) {
      return 'Tu señal GPS está imprecisa. Muévete a un lugar abierto, actualiza el GPS y reintenta.';
    }

    if (message.includes('location is required')) {
      return 'Necesitamos tu ubicación para verificar la llegada. Activa el GPS y reintenta.';
    }

    if (message.includes('guide_on_way')) {
      return 'La llegada solo se verifica mientras vas en camino.';
    }

    return 'No pudimos verificar tu llegada. Reintenta en unos segundos.';
  }

  /** Quita y repone la clase de animacion para que el cambio de estado se vea. */
  private replayStateAnim(): void {
    this.stateAnim = false;
    setTimeout(() => (this.stateAnim = true), 20);
  }

  private distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const earthRadiusM = 6371000;
    const toRad = (value: number) => (value * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

    return Math.round(earthRadiusM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  private runAction(action: string, callback: () => Observable<ServiceRequest>): void {
    if (this.actionLoading) {
      return;
    }

    this.actionLoading = action;
    this.errorMessage = '';

    callback().subscribe({
      next: (service) => {
        this.actionLoading = '';
        this.cancelOpen = false;
        this.cancelReason = '';
        this.setService(service);
      },
      error: () => {
        this.actionLoading = '';
        this.errorMessage = 'No pudimos actualizar el estado del servicio.';
      },
    });
  }

  /** GPS en vivo solo mientras el servicio esta en un estado operativo. */
  private syncTracking(): void {
    const shouldTrack = !!this.service && ACTIVE_STATUSES.includes(this.service.status);

    if (shouldTrack) {
      this.liveLocation.start();
    } else {
      this.liveLocation.stop();
    }
  }

  private startRealtime(): void {
    if (this.realtimeSub) {
      return;
    }

    this.realtimeSub = this.realtime.serviceUpdated$.subscribe((service) => {
      if (this.service && service.id === this.service.id) {
        this.setService(service);
      }
    });

    // Mensajes rapidos en vivo (los propios tambien llegan por la sala).
    this.messageSub = this.realtime.message$.subscribe((message) => {
      if (this.service && message.serviceId === this.service.id) {
        this.pushMessage(message);
      }
    });
  }

  private ensureJoined(serviceId: string): void {
    if (this.joinedServiceId === serviceId) {
      return;
    }

    if (this.joinedServiceId) {
      this.realtime.leaveService(this.joinedServiceId);
    }

    this.realtime.joinService(serviceId);
    this.joinedServiceId = serviceId;
  }

  private startPolling(): void {
    if (this.pollTimer) {
      return;
    }

    this.pollTimer = setInterval(() => this.load(true), 8000);
  }

  private teardown(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }

    this.realtimeSub?.unsubscribe();
    this.realtimeSub = undefined;

    this.messageSub?.unsubscribe();
    this.messageSub = undefined;

    if (this.joinedServiceId) {
      this.realtime.leaveService(this.joinedServiceId);
      this.joinedServiceId = undefined;
    }

    this.liveLocation.stop();
  }
}
