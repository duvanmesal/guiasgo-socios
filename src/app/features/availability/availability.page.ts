import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { GuideProfileStore } from '../../core/facades/guide-profile.store';
import { AppTabBarComponent } from '../../shared/components/app-tab-bar/app-tab-bar.component';

@Component({
  selector: 'app-availability',
  templateUrl: './availability.page.html',
  styleUrls: ['./availability.page.scss'],
  imports: [
    AppTabBarComponent,
    FormsModule,
    IonContent,
    IonFooter,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonTitle,
    IonToggle,
    IonToolbar,
    NgIf,
  ],
})
export class AvailabilityPage {
  readonly store = inject(GuideProfileStore);

  availableNow = false;
  loading = false;
  saving = false;
  errorMessage = '';
  successMessage = '';

  private readonly router = inject(Router);

  ionViewWillEnter(): void {
    this.load();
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
