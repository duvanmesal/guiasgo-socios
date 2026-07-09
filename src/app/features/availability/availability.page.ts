import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { REQUIRED_DOCUMENTS } from '../../core/constants/catalog.constants';
import { GuideProfileStore } from '../../core/facades/guide-profile.store';
import { GuideCertification } from '../../core/models/domain.models';
import { GuideCertificationsApiService } from '../../core/services/guide-certifications-api.service';
import { AppTabBarComponent } from '../../shared/components/app-tab-bar/app-tab-bar.component';

@Component({
  selector: 'app-availability',
  templateUrl: './availability.page.html',
  styleUrls: ['./availability.page.scss'],
  imports: [
    AppTabBarComponent,
    FormsModule,
    IonButton,
    IonContent,
    IonFooter,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonTitle,
    IonToggle,
    IonToolbar,
    NgFor,
    NgIf,
    RouterLink,
  ],
})
export class AvailabilityPage {
  readonly store = inject(GuideProfileStore);

  availableNow = false;
  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';
  documents: GuideCertification[] = [];

  private readonly certificationsApi = inject(GuideCertificationsApiService);
  private readonly router = inject(Router);

  ionViewWillEnter(): void {
    this.load();
  }

  /** Tipos obligatorios que aun no tienen documento aprobado. */
  missingRequired(): string[] {
    return REQUIRED_DOCUMENTS.filter(
      (def) =>
        !this.documents.some(
          (doc) => doc.documentType === def.type && doc.status === 'approved',
        ),
    ).map((def) => def.label);
  }

  /** El switch se habilita solo cuando no hay ninguna causa de bloqueo. */
  canToggle(): boolean {
    return this.store.isApproved() && this.missingRequired().length === 0;
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.store.load().subscribe({
      next: (profile) => {
        this.availableNow = profile.isAvailable;
        this.loading = false;
      },
      error: (error: unknown) => {
        this.loading = false;

        if (error instanceof HttpErrorResponse && error.status === 404) {
          void this.router.navigate(['/onboarding/profile'], { replaceUrl: true });
          return;
        }

        this.errorMessage = 'No pudimos cargar tu disponibilidad actual.';
      },
    });

    this.certificationsApi.listMyCertifications().subscribe({
      next: (documents) => (this.documents = documents),
      error: () => undefined,
    });
  }

  /** El toggle guarda de inmediato; si la API rechaza, revierte el switch. */
  onToggle(): void {
    const requested = this.availableNow;
    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.store.updateAvailability(requested).subscribe({
      next: (profile) => {
        this.availableNow = profile.isAvailable;
        this.saving = false;
        this.successMessage = profile.isAvailable
          ? 'Listo: estas visible para los turistas.'
          : 'Quedaste como no disponible.';
      },
      error: (error: unknown) => {
        this.saving = false;
        this.availableNow = !requested;

        if (error instanceof HttpErrorResponse && error.status === 409) {
          const message = String(
            (error.error as { message?: string })?.message ?? '',
          );

          if (message.includes('Missing approved required documents')) {
            const missing = message.split(':')[1]?.trim();
            this.errorMessage = missing
              ? `Te faltan documentos obligatorios aprobados: ${missing}. Completalos en la pestaña Documentos.`
              : 'Te faltan documentos obligatorios aprobados. Completalos en la pestaña Documentos.';
            return;
          }

          this.errorMessage =
            'Tu perfil aun no esta aprobado. Cuando el equipo verifique tus documentos podras activarte.';
          return;
        }

        this.errorMessage = 'No pudimos guardar tu disponibilidad. Intenta de nuevo.';
      },
    });
  }
}
