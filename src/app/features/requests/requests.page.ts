import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnDestroy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  IonButton,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { GuideProfileStore } from '../../core/facades/guide-profile.store';
import { ServiceRequest } from '../../core/models/domain.models';
import { RealtimeService } from '../../core/services/realtime.service';
import { ServicesApiService } from '../../core/services/services-api.service';
import { AppTabBarComponent } from '../../shared/components/app-tab-bar/app-tab-bar.component';

@Component({
  selector: 'app-requests',
  templateUrl: './requests.page.html',
  styleUrls: ['./requests.page.scss'],
  imports: [
    AppTabBarComponent,
    CurrencyPipe,
    IonButton,
    IonContent,
    IonFooter,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonText,
    IonTitle,
    IonToolbar,
    NgFor,
    NgIf,
    RouterLink,
  ],
})
export class RequestsPage implements OnDestroy {
  requests: ServiceRequest[] = [];
  loading = false;
  errorMessage = '';
  infoMessage = '';
  actionLoadingId: string | null = null;

  readonly store = inject(GuideProfileStore);

  private readonly services = inject(ServicesApiService);
  private readonly realtime = inject(RealtimeService);
  private readonly router = inject(Router);
  private pollTimer?: ReturnType<typeof setInterval>;
  private tickTimer?: ReturnType<typeof setInterval>;
  private realtimeSubs: Subscription[] = [];

  ionViewWillEnter(): void {
    this.load();
    this.startPolling();
    this.startTick();
    this.startRealtime();
  }

  ionViewWillLeave(): void {
    this.stopPolling();
    this.stopTick();
    this.stopRealtime();
  }

  ngOnDestroy(): void {
    this.stopPolling();
    this.stopTick();
    this.stopRealtime();
  }

  load(silent = false): void {
    if (!silent) {
      this.loading = true;
    }

    this.errorMessage = '';

    this.services.listMine('requested', 1, 20).subscribe({
      next: (response) => {
        this.requests = response.items;
        this.loading = false;
      },
      error: () => {
        if (!silent) {
          this.loading = false;
        }

        this.errorMessage = 'No pudimos cargar tus solicitudes.';
      },
    });
  }

  accept(request: ServiceRequest): void {
    this.actionLoadingId = request.id;
    this.infoMessage = '';

    this.services.accept(request.id).subscribe({
      next: () => {
        this.actionLoadingId = null;
        this.removeRequest(request.id);
        // El siguiente paso del socio vive en la pantalla de servicio activo.
        void this.router.navigate(['/service/active']);
      },
      error: (error: unknown) => {
        this.actionLoadingId = null;

        // 409: otro guia gano la carrera. Quitamos la solicitud y avisamos.
        if (error instanceof HttpErrorResponse && error.status === 409) {
          this.removeRequest(request.id);
          this.infoMessage = 'Esta solicitud ya fue tomada por otro guia.';
          return;
        }

        this.errorMessage = 'No pudimos aceptar la solicitud.';
      },
    });
  }

  reject(request: ServiceRequest): void {
    this.actionLoadingId = request.id;

    this.services.reject(request.id, 'Sin disponibilidad en este momento').subscribe({
      next: () => {
        this.actionLoadingId = null;
        this.removeRequest(request.id);
      },
      error: () => {
        this.actionLoadingId = null;
        this.errorMessage = 'No pudimos rechazar la solicitud.';
      },
    });
  }

  remainingSeconds(request: ServiceRequest): number {
    const expiresAt = request.currentAttemptExpiresAt ?? request.expiresAt;

    if (!expiresAt) {
      return 0;
    }

    return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000));
  }

  isExpiringSoon(request: ServiceRequest): boolean {
    const seconds = this.remainingSeconds(request);

    return seconds > 0 && seconds <= 15;
  }

  /** Tick de 1s: mantiene el contador de cada oferta visible y al dia. */
  private startTick(): void {
    if (this.tickTimer) {
      return;
    }

    this.tickTimer = setInterval(() => {
      // Reasignar el arreglo dispara la deteccion de cambios del contador.
      this.requests = [...this.requests];
    }, 1000);
  }

  private stopTick(): void {
    if (!this.tickTimer) {
      return;
    }

    clearInterval(this.tickTimer);
    this.tickTimer = undefined;
  }

  private startRealtime(): void {
    if (this.realtimeSubs.length) {
      return;
    }

    // Nueva solicitud broadcast: la mostramos al instante (push), sin esperar el poll.
    this.realtimeSubs.push(
      this.realtime.offered$.subscribe((request) => {
        this.infoMessage = '';
        if (!this.requests.some((item) => item.id === request.id)) {
          this.requests = [request, ...this.requests];
        }
      }),
    );

    // Otro guia la tomo: la retiramos de la lista.
    this.realtimeSubs.push(
      this.realtime.taken$.subscribe(({ serviceId }) => this.removeRequest(serviceId)),
    );
  }

  private stopRealtime(): void {
    this.realtimeSubs.forEach((sub) => sub.unsubscribe());
    this.realtimeSubs = [];
  }

  private removeRequest(id: string): void {
    this.requests = this.requests.filter((item) => item.id !== id);
  }

  private startPolling(): void {
    if (this.pollTimer) {
      return;
    }

    // Respaldo por si el socket cae; el push de realtime cubre el caso normal.
    this.pollTimer = setInterval(() => this.load(true), 10000);
  }

  private stopPolling(): void {
    if (!this.pollTimer) {
      return;
    }

    clearInterval(this.pollTimer);
    this.pollTimer = undefined;
  }
}
