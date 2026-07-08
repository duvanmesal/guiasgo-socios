import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonText,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import {
  FALLBACK_CITIES,
  FALLBACK_LANGUAGES,
  FALLBACK_SPECIALTIES,
} from '../../core/constants/catalog.constants';
import { AuthFacade } from '../../core/facades/auth.facade';
import { GuideProfileStore } from '../../core/facades/guide-profile.store';
import { GuideProfile } from '../../core/models/domain.models';
import { CatalogsApiService } from '../../core/services/catalogs-api.service';
import { SessionService } from '../../core/services/session.service';
import { AppTabBarComponent } from '../../shared/components/app-tab-bar/app-tab-bar.component';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.page.html',
  styleUrls: ['./profile.page.scss'],
  imports: [
    AppTabBarComponent,
    FormsModule,
    IonButton,
    IonContent,
    IonFooter,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    IonText,
    IonTextarea,
    IonTitle,
    IonToolbar,
    NgFor,
    NgIf,
  ],
})
export class ProfilePage {
  bio = '';
  city = '';
  languages: string[] = [];
  specialties: string[] = [];
  hourlyRate: number | null = null;
  yearsExperience: number | null = null;

  cities = FALLBACK_CITIES;
  languageOptions = FALLBACK_LANGUAGES;
  specialtyOptions = FALLBACK_SPECIALTIES;

  loading = false;
  saving = false;
  loggingOut = false;
  errorMessage = '';
  successMessage = '';
  fieldErrors: Partial<Record<'bio' | 'city' | 'languages' | 'specialties' | 'hourlyRate', string>> = {};

  readonly session = inject(SessionService);

  private readonly store = inject(GuideProfileStore);
  private readonly catalogs = inject(CatalogsApiService);
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);

  ionViewWillEnter(): void {
    this.loadCatalogs();
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.store.load().subscribe({
      next: (profile) => {
        this.fillForm(profile);
        this.loading = false;
      },
      error: (error: unknown) => {
        this.loading = false;

        if (error instanceof HttpErrorResponse && error.status === 404) {
          void this.router.navigate(['/onboarding/profile'], { replaceUrl: true });
          return;
        }

        this.errorMessage = 'No pudimos cargar tu perfil.';
      },
    });
  }

  submit(): void {
    if (this.saving || !this.validate()) {
      return;
    }

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.store
      .update({
        bio: this.bio.trim(),
        city: this.city,
        languages: this.languages,
        specialties: this.specialties,
        hourlyRate: this.hourlyRate!,
        yearsExperience: this.yearsExperience ?? undefined,
      })
      .subscribe({
        next: (profile) => {
          this.fillForm(profile);
          this.saving = false;
          this.successMessage = 'Perfil actualizado.';
        },
        error: () => {
          this.saving = false;
          this.errorMessage = 'No pudimos guardar los cambios. Intenta de nuevo.';
        },
      });
  }

  logout(): void {
    if (this.loggingOut) {
      return;
    }

    this.loggingOut = true;

    this.auth.logout().subscribe({
      next: () => this.exit(),
      // Aunque la API falle, cerramos la sesion local.
      error: () => {
        this.session.clear();
        this.exit();
      },
    });
  }

  private exit(): void {
    this.loggingOut = false;
    this.store.reset();
    void this.router.navigate(['/welcome'], { replaceUrl: true });
  }

  private fillForm(profile: GuideProfile): void {
    this.bio = profile.bio;
    this.city = profile.city;
    this.languages = [...profile.languages];
    this.specialties = [...profile.specialties];
    this.hourlyRate = profile.hourlyRate;
    this.yearsExperience = profile.yearsExperience || null;
  }

  private loadCatalogs(): void {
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
