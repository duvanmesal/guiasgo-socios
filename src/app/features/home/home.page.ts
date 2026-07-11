import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { REQUIRED_DOCUMENTS, VERIFICATION_STATUS_LABELS } from '../../core/constants/catalog.constants';
import { GuideProfileStore } from '../../core/facades/guide-profile.store';
import { GuideCertification, ServiceRequest, ServiceStatus } from '../../core/models/domain.models';
import { GuideCertificationsApiService } from '../../core/services/guide-certifications-api.service';
import { NotificationsService } from '../../core/services/notifications.service';
import { ServicesApiService } from '../../core/services/services-api.service';
import { SessionService } from '../../core/services/session.service';

const ACTIVE_STATUSES: ServiceStatus[] = [
  'accepted',
  'guide_on_way',
  'meeting_point',
  'in_progress',
];
import { AppTabBarComponent } from '../../shared/components/app-tab-bar/app-tab-bar.component';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  imports: [
    AppTabBarComponent,
    IonButton,
    IonButtons,
    IonContent,
    IonFooter,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonTitle,
    IonToolbar,
    NgIf,
    RouterLink,
  ],
})
export class HomePage {
  readonly verificationLabels = VERIFICATION_STATUS_LABELS;
  readonly store = inject(GuideProfileStore);
  readonly notifications = inject(NotificationsService);

  documents: GuideCertification[] = [];
  activeService: ServiceRequest | null = null;
  loading = false;
  errorMessage = '';

  private readonly certificationsApi = inject(GuideCertificationsApiService);
  private readonly servicesApi = inject(ServicesApiService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  get firstName(): string {
    const fullName = this.session.currentUser()?.fullName ?? '';
    return fullName.split(' ')[0] || 'guia';
  }

  get pendingDocuments(): number {
    return this.documents.filter((doc) => doc.status === 'pending').length;
  }

  get requiredTotal(): number {
    return REQUIRED_DOCUMENTS.length;
  }

  get approvedRequired(): number {
    return REQUIRED_DOCUMENTS.filter((def) =>
      this.documents.some(
        (doc) => doc.documentType === def.type && doc.status === 'approved',
      ),
    ).length;
  }

  get rejectedRequired(): number {
    return this.documents.filter(
      (doc) => doc.isRequired && doc.status === 'rejected',
    ).length;
  }

  ionViewWillEnter(): void {
    this.load();

    // Badge de notificaciones: sincroniza el contador y lo engancha al socket.
    this.notifications.bind();
    this.notifications.list().subscribe({ error: () => undefined });
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.store.load().subscribe({
      next: () => {
        this.loading = false;
      },
      error: (error: unknown) => {
        this.loading = false;

        if (error instanceof HttpErrorResponse && error.status === 404) {
          // Cuenta de guia sin perfil profesional: retoma el flujo inicial.
          void this.router.navigate(['/onboarding/profile'], { replaceUrl: true });
          return;
        }

        this.errorMessage = 'No pudimos cargar tu informacion. Revisa tu conexion.';
      },
    });

    this.certificationsApi.listMyCertifications().subscribe({
      next: (documents) => (this.documents = documents),
      error: () => undefined,
    });

    this.servicesApi.listMine(undefined, 1, 50).subscribe({
      next: (response) => {
        this.activeService =
          response.items.find((item) => ACTIVE_STATUSES.includes(item.status)) ?? null;
      },
      error: () => undefined,
    });
  }
}
