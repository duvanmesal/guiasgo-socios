import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonInput,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
  IonTextarea,
} from '@ionic/angular/standalone';

import {
  FALLBACK_CITIES,
  FALLBACK_LANGUAGES,
  FALLBACK_SPECIALTIES,
} from '../../../core/constants/catalog.constants';
import { GuideProfileStore } from '../../../core/facades/guide-profile.store';
import { CatalogsApiService } from '../../../core/services/catalogs-api.service';
import { OnboardingStepsComponent } from '../../../shared/components/onboarding-steps/onboarding-steps.component';

@Component({
  selector: 'app-profile-setup',
  templateUrl: './profile-setup.page.html',
  styleUrls: ['./profile-setup.page.scss'],
  imports: [
    FormsModule,
    IonButton,
    IonContent,
    IonInput,
    IonItem,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonText,
    IonTextarea,
    NgFor,
    NgIf,
    OnboardingStepsComponent,
  ],
})
export class ProfileSetupPage {
  bio = '';
  city = '';
  languages: string[] = [];
  specialties: string[] = [];
  hourlyRate: number | null = null;
  yearsExperience: number | null = null;

  cities = FALLBACK_CITIES;
  languageOptions = FALLBACK_LANGUAGES;
  specialtyOptions = FALLBACK_SPECIALTIES;

  saving = false;
  errorMessage = '';
  fieldErrors: Partial<Record<'bio' | 'city' | 'languages' | 'specialties' | 'hourlyRate', string>> = {};

  private readonly catalogs = inject(CatalogsApiService);
  private readonly profileStore = inject(GuideProfileStore);
  private readonly router = inject(Router);

  ionViewWillEnter(): void {
    this.loadCatalogs();

    // Si el perfil ya existe (ej. volvio atras en el flujo), saltamos al paso 3.
    this.profileStore.load().subscribe({
      next: () => void this.router.navigate(['/onboarding/documents'], { replaceUrl: true }),
      error: () => undefined,
    });
  }

  submit(): void {
    if (this.saving || !this.validate()) {
      return;
    }

    this.saving = true;
    this.errorMessage = '';

    this.profileStore
      .create({
        bio: this.bio.trim(),
        city: this.city,
        languages: this.languages,
        specialties: this.specialties,
        hourlyRate: this.hourlyRate!,
        supportsHourly: true,
        yearsExperience: this.yearsExperience ?? undefined,
      })
      .subscribe({
        next: () => {
          this.saving = false;
          void this.router.navigate(['/onboarding/documents'], { replaceUrl: true });
        },
        error: (error: unknown) => {
          this.saving = false;

          if (error instanceof HttpErrorResponse && error.status === 409) {
            // El perfil ya existia; continuamos el flujo sin bloquear al socio.
            void this.router.navigate(['/onboarding/documents'], { replaceUrl: true });
            return;
          }

          if (error instanceof HttpErrorResponse && error.status === 400) {
            this.errorMessage = 'Revisa los datos del formulario e intenta de nuevo.';
            return;
          }

          this.errorMessage = 'No pudimos guardar tu perfil. Intenta de nuevo.';
        },
      });
  }

  private loadCatalogs(): void {
    // Los catalogos oficiales reemplazan el fallback local cuando responden.
    this.catalogs.listCities().subscribe({
      next: (cities) => {
        if (cities.length) {
          this.cities = cities.map((item) => item.name);
        }
      },
      error: () => undefined,
    });

    this.catalogs.listLanguages().subscribe({
      next: (languages) => {
        if (languages.length) {
          this.languageOptions = languages.map((item) => item.name);
        }
      },
      error: () => undefined,
    });

    this.catalogs.listSpecialties().subscribe({
      next: (specialties) => {
        if (specialties.length) {
          this.specialtyOptions = specialties.map((item) => item.name);
        }
      },
      error: () => undefined,
    });
  }

  private validate(): boolean {
    this.fieldErrors = {};

    if (this.bio.trim().length < 20) {
      this.fieldErrors.bio = 'Cuentanos un poco mas: minimo 20 caracteres.';
    }

    if (!this.city) {
      this.fieldErrors.city = 'Selecciona tu ciudad base.';
    }

    if (!this.languages.length) {
      this.fieldErrors.languages = 'Selecciona al menos un idioma.';
    }

    if (!this.specialties.length) {
      this.fieldErrors.specialties = 'Selecciona al menos una especialidad.';
    }

    if (this.hourlyRate === null || this.hourlyRate <= 0) {
      this.fieldErrors.hourlyRate = 'Define tu tarifa por hora en pesos.';
    }

    return Object.keys(this.fieldErrors).length === 0;
  }
}
