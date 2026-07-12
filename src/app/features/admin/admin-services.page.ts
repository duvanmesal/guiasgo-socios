import { CurrencyPipe, DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { SERVICE_STATUS_LABELS } from '../../core/constants/catalog.constants';
import { ServiceRequest } from '../../core/models/domain.models';
import { SupportApiService } from '../../core/services/support-api.service';

/** Panel de soporte: servicios activos en vivo para intervenir a tiempo. */
@Component({
  selector: 'app-admin-services',
  templateUrl: './admin-services.page.html',
  styleUrls: ['./admin-services.page.scss'],
  imports: [
    CurrencyPipe,
    DatePipe,
    IonBackButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonTitle,
    IonToolbar,
    NgFor,
    NgIf,
    RouterLink,
  ],
})
export class AdminServicesPage {
  readonly labels = SERVICE_STATUS_LABELS;

  services: ServiceRequest[] = [];
  loading = false;
  errorMessage = '';

  private readonly supportApi = inject(SupportApiService);
  private pollTimer?: ReturnType<typeof setInterval>;

  ionViewWillEnter(): void {
    this.load();
    this.pollTimer = setInterval(() => this.load(true), 15000);
  }

  ionViewWillLeave(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }
  }

  load(silent = false): void {
    if (!silent) {
      this.loading = true;
    }

    this.errorMessage = '';

    this.supportApi.listActiveServices().subscribe({
      next: (services) => {
        this.loading = false;
        this.services = services;
      },
      error: () => {
        this.loading = false;

        if (!silent) {
          this.errorMessage = 'No pudimos cargar los servicios activos.';
        }
      },
    });
  }
}
