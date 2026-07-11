import { DecimalPipe, NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import {
  AdminExperience,
  ExperienceStop,
  ExperiencesApiService,
} from '../../core/services/experiences-api.service';

/** Borrador del formulario de nueva parada. */
interface StopDraft {
  title: string;
  description: string;
  latitude: string;
  longitude: string;
  estimatedMinutes: string;
}

const EMPTY_DRAFT: StopDraft = {
  title: '',
  description: '',
  latitude: '',
  longitude: '',
  estimatedMinutes: '',
};

/**
 * Administracion de rutas estructuradas: el equipo de operaciones agrega,
 * reordena y elimina las paradas de cada experiencia del catalogo.
 */
@Component({
  selector: 'app-admin-experiences',
  templateUrl: './admin-experiences.page.html',
  styleUrls: ['./admin-experiences.page.scss'],
  imports: [
    DecimalPipe,
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonTitle,
    IonToolbar,
    NgFor,
    NgIf,
  ],
})
export class AdminExperiencesPage {
  experiences: AdminExperience[] = [];
  selected: AdminExperience | null = null;
  stops: ExperienceStop[] = [];

  loading = false;
  stopsLoading = false;
  saving = false;
  errorMessage = '';
  formError = '';
  draft: StopDraft = { ...EMPTY_DRAFT };

  private readonly experiencesApi = inject(ExperiencesApiService);

  ionViewWillEnter(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.experiencesApi.listAdmin().subscribe({
      next: (experiences) => {
        this.experiences = experiences;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'No pudimos cargar el catalogo de experiencias.';
      },
    });
  }

  select(experience: AdminExperience): void {
    this.selected = experience;
    this.stops = [];
    this.draft = { ...EMPTY_DRAFT };
    this.formError = '';
    this.loadStops();
  }

  backToList(): void {
    this.selected = null;
    this.stops = [];
  }

  addStop(): void {
    const experience = this.selected;

    if (!experience || this.saving) {
      return;
    }

    const latitude = Number(this.draft.latitude);
    const longitude = Number(this.draft.longitude);
    const minutes = this.draft.estimatedMinutes ? Number(this.draft.estimatedMinutes) : undefined;

    if (this.draft.title.trim().length < 2) {
      this.formError = 'Escribe el nombre de la parada.';
      return;
    }

    if (!this.draft.latitude || !this.draft.longitude || Number.isNaN(latitude) || Number.isNaN(longitude)) {
      this.formError = 'Latitud y longitud son obligatorias (usa punto decimal).';
      return;
    }

    if (minutes !== undefined && (!Number.isInteger(minutes) || minutes < 1)) {
      this.formError = 'Los minutos estimados deben ser un entero positivo.';
      return;
    }

    this.saving = true;
    this.formError = '';

    this.experiencesApi
      .addStop(experience.id, {
        title: this.draft.title.trim(),
        description: this.draft.description.trim() || undefined,
        latitude,
        longitude,
        estimatedMinutes: minutes,
      })
      .subscribe({
        next: () => {
          this.saving = false;
          this.draft = { ...EMPTY_DRAFT };
          this.loadStops();
        },
        error: () => {
          this.saving = false;
          this.formError = 'No pudimos guardar la parada. Revisa los datos.';
        },
      });
  }

  removeStop(stop: ExperienceStop): void {
    const experience = this.selected;

    if (!experience || this.saving) {
      return;
    }

    this.saving = true;

    this.experiencesApi.deleteStop(experience.id, stop.id).subscribe({
      next: () => {
        this.saving = false;
        this.loadStops();
      },
      error: () => {
        this.saving = false;
        this.formError = 'No pudimos eliminar la parada.';
      },
    });
  }

  /** Sube o baja la parada un lugar y persiste el orden completo. */
  move(stop: ExperienceStop, direction: -1 | 1): void {
    const experience = this.selected;
    const index = this.stops.findIndex((item) => item.id === stop.id);
    const target = index + direction;

    if (!experience || this.saving || index < 0 || target < 0 || target >= this.stops.length) {
      return;
    }

    const ids = this.stops.map((item) => item.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];

    this.saving = true;

    this.experiencesApi.reorderStops(experience.id, ids).subscribe({
      next: (stops) => {
        this.saving = false;
        this.stops = stops;
      },
      error: () => {
        this.saving = false;
        this.formError = 'No pudimos reordenar la ruta.';
      },
    });
  }

  totalMinutes(): number {
    return this.stops.reduce((total, stop) => total + (stop.estimatedMinutes ?? 0), 0);
  }

  private loadStops(): void {
    const experience = this.selected;

    if (!experience) {
      return;
    }

    this.stopsLoading = true;

    this.experiencesApi.listStops(experience.id).subscribe({
      next: (stops) => {
        this.stops = stops;
        this.stopsLoading = false;
        // Refleja el conteo en la lista sin recargar todo el catalogo.
        experience.stopCount = stops.filter((stop) => stop.isActive).length;
      },
      error: () => {
        this.stopsLoading = false;
        this.formError = 'No pudimos cargar las paradas.';
      },
    });
  }
}
