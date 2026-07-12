import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { SERVICE_STATUS_LABELS } from '../../core/constants/catalog.constants';
import {
  SupportApiService,
  SupportTimeline,
} from '../../core/services/support-api.service';
import {
  MapCanvasComponent,
  MapLatLng,
  MapMarker,
} from '../../shared/components/map-canvas/map-canvas.component';

/** Etiquetas legibles de la bitacora operativa. */
const EVENT_LABELS: Record<string, string> = {
  requested: 'Solicitud creada',
  offered: 'Ofertada a candidatos',
  accepted: 'Guía aceptó',
  guide_on_way: 'Guía en camino',
  location_update: 'Ubicación registrada',
  arrival_failed: 'Verificación de llegada falló',
  arrival_verified: 'Llegada verificada',
  started: 'Recorrido iniciado',
  completed: 'Servicio completado',
  cancelled: 'Servicio cancelado',
  reported: 'Servicio reportado',
  message_sent: 'Mensaje rápido',
};

/** Eventos que soporte debe mirar primero. */
const CRITICAL_EVENTS = ['arrival_failed', 'cancelled', 'reported'];

/** Linea de tiempo completa de un servicio para soporte. */
@Component({
  selector: 'app-admin-service-timeline',
  templateUrl: './admin-service-timeline.page.html',
  styleUrls: ['./admin-service-timeline.page.scss'],
  imports: [
    CurrencyPipe,
    DatePipe,
    IonBackButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonSpinner,
    IonTitle,
    IonToolbar,
    MapCanvasComponent,
    NgFor,
    NgIf,
  ],
})
export class AdminServiceTimelinePage {
  readonly labels = SERVICE_STATUS_LABELS;

  timeline: SupportTimeline | null = null;
  loading = false;
  errorMessage = '';

  mapCenter: MapLatLng | null = null;
  mapMarkers: MapMarker[] = [];
  mapRoute: MapLatLng[] | null = null;
  mapMeeting: MapLatLng | null = null;

  private readonly supportApi = inject(SupportApiService);
  private readonly route = inject(ActivatedRoute);

  ionViewWillEnter(): void {
    this.load();
  }

  eventLabel(type: string): string {
    return EVENT_LABELS[type] ?? type;
  }

  isCritical(type: string): boolean {
    return CRITICAL_EVENTS.includes(type);
  }

  load(): void {
    const id = this.route.snapshot.paramMap.get('id');

    if (!id) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.supportApi.getTimeline(id).subscribe({
      next: (timeline) => {
        this.loading = false;
        this.timeline = timeline;
        this.buildMap(timeline);
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'No pudimos cargar la línea de tiempo.';
      },
    });
  }

  /** Recorrido historico del guia + punto de encuentro. */
  private buildMap(timeline: SupportTimeline): void {
    const locations = timeline.locations;
    const last = locations[locations.length - 1];
    const service = timeline.service;

    this.mapRoute =
      locations.length > 1
        ? locations.map((location) => ({ lat: location.latitude, lng: location.longitude }))
        : null;
    this.mapMarkers = last ? [{ lat: last.latitude, lng: last.longitude, kind: 'active' }] : [];
    this.mapMeeting =
      service.meetingLatitude != null && service.meetingLongitude != null
        ? { lat: service.meetingLatitude, lng: service.meetingLongitude }
        : null;
    this.mapCenter = last
      ? { lat: last.latitude, lng: last.longitude }
      : this.mapMeeting;
  }
}
