import { CurrencyPipe, NgIf } from '@angular/common';
import { Component, inject, OnDestroy } from '@angular/core';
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
import { ServiceRequest, ServiceStatus } from '../../core/models/domain.models';
import { GuideLiveLocationService } from '../../core/services/guide-live-location.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { ServicesApiService } from '../../core/services/services-api.service';

interface PrimaryAction {
  id: string;
  label: string;
  hint: string;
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

  private readonly servicesApi = inject(ServicesApiService);
  private readonly realtime = inject(RealtimeService);
  private readonly liveLocation = inject(GuideLiveLocationService);
  private readonly router = inject(Router);

  private pollTimer?: ReturnType<typeof setInterval>;
  private realtimeSub?: Subscription;
  private joinedServiceId?: string;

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
        id: 'meeting-point',
        label: 'Llegué al punto',
        hint: 'Marca tu llegada al punto de encuentro.',
      },
      meeting_point: {
        id: 'start',
        label: 'Iniciar recorrido',
        hint: 'Con el turista contigo, inicia el servicio.',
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

    const calls: Record<string, () => Observable<ServiceRequest>> = {
      'on-way': () => this.servicesApi.markOnWay(service.id),
      'meeting-point': () => this.servicesApi.markMeetingPoint(service.id),
      start: () => this.servicesApi.start(service.id),
      complete: () => this.servicesApi.complete(service.id),
    };

    this.runAction(action.id, calls[action.id]);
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
    this.service = service;

    if (service) {
      this.ensureJoined(service.id);
    }

    this.syncTracking();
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
        this.service = service;
        this.syncTracking();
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
        this.service = service;
        this.syncTracking();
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

    if (this.joinedServiceId) {
      this.realtime.leaveService(this.joinedServiceId);
      this.joinedServiceId = undefined;
    }

    this.liveLocation.stop();
  }
}
