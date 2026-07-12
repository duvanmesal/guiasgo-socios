import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, inject, NgZone } from '@angular/core';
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
  IonToggle,
  IonToolbar,
} from '@ionic/angular/standalone';

import {
  GuideSchedule,
  GuideScheduleApiService,
  UnavailableBlock,
} from '../../core/services/guide-schedule-api.service';

/** Fila editable del horario semanal (una franja por dia). */
interface DayRow {
  weekday: number;
  label: string;
  enabled: boolean;
  startTime: string;
  endTime: string;
}

const DAY_LABELS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/**
 * Agenda avanzada del socio: horario semanal, bloqueos puntuales y zona
 * de servicio. "Disponible ahora" sigue siendo el interruptor inmediato;
 * esto define cuándo y dónde lo encuentra el matching.
 */
@Component({
  selector: 'app-schedule',
  templateUrl: './schedule.page.html',
  styleUrls: ['./schedule.page.scss'],
  imports: [
    DatePipe,
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonTitle,
    IonToggle,
    IonToolbar,
    NgFor,
    NgIf,
  ],
})
export class SchedulePage {
  days: DayRow[] = DAY_LABELS.map((label, weekday) => ({
    weekday,
    label,
    enabled: false,
    startTime: '08:00',
    endTime: '18:00',
  }));

  blocks: UnavailableBlock[] = [];
  blockDraft = { startsAt: '', endsAt: '', reason: '' };

  /** Zona de servicio unica (circulo centro + radio). */
  areaEnabled = false;
  areaLat = '';
  areaLng = '';
  areaRadius = '15';

  loading = false;
  savingSlots = false;
  savingBlock = false;
  savingArea = false;
  gpsLoading = false;
  errorMessage = '';
  feedback = '';

  private readonly api = inject(GuideScheduleApiService);
  private readonly zone = inject(NgZone);

  ionViewWillEnter(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.api.get().subscribe({
      next: (schedule) => {
        this.loading = false;
        this.applySchedule(schedule);
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'No pudimos cargar tu agenda.';
      },
    });
  }

  saveSlots(): void {
    if (this.savingSlots) {
      return;
    }

    const active = this.days.filter((day) => day.enabled);

    for (const day of active) {
      if (!day.startTime || !day.endTime || day.startTime >= day.endTime) {
        this.errorMessage = `Revisa el horario de ${day.label}: la hora inicial debe ser menor a la final.`;
        return;
      }
    }

    this.savingSlots = true;
    this.errorMessage = '';

    this.api
      .replaceSlots(
        active.map((day) => ({
          weekday: day.weekday,
          startTime: day.startTime,
          endTime: day.endTime,
          isActive: true,
        })),
      )
      .subscribe({
        next: (schedule) => {
          this.savingSlots = false;
          this.applySchedule(schedule);
          this.flash(
            active.length
              ? 'Horario semanal guardado.'
              : 'Horario sin restricción: recibes solicitudes a toda hora.',
          );
        },
        error: () => {
          this.savingSlots = false;
          this.errorMessage = 'No pudimos guardar el horario.';
        },
      });
  }

  addBlock(): void {
    if (this.savingBlock) {
      return;
    }

    if (!this.blockDraft.startsAt || !this.blockDraft.endsAt) {
      this.errorMessage = 'Elige inicio y fin del bloqueo.';
      return;
    }

    const startsAt = new Date(this.blockDraft.startsAt);
    const endsAt = new Date(this.blockDraft.endsAt);

    if (startsAt >= endsAt) {
      this.errorMessage = 'El inicio del bloqueo debe ser antes del fin.';
      return;
    }

    this.savingBlock = true;
    this.errorMessage = '';

    this.api
      .addBlock({
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        reason: this.blockDraft.reason.trim() || undefined,
      })
      .subscribe({
        next: (schedule) => {
          this.savingBlock = false;
          this.blockDraft = { startsAt: '', endsAt: '', reason: '' };
          this.applySchedule(schedule);
          this.flash('Bloqueo agregado.');
        },
        error: () => {
          this.savingBlock = false;
          this.errorMessage = 'No pudimos guardar el bloqueo.';
        },
      });
  }

  removeBlock(block: UnavailableBlock): void {
    if (this.savingBlock) {
      return;
    }

    this.savingBlock = true;

    this.api.removeBlock(block.id).subscribe({
      next: (schedule) => {
        this.savingBlock = false;
        this.applySchedule(schedule);
      },
      error: () => {
        this.savingBlock = false;
        this.errorMessage = 'No pudimos eliminar el bloqueo.';
      },
    });
  }

  saveArea(): void {
    if (this.savingArea) {
      return;
    }

    if (!this.areaEnabled) {
      this.persistAreas([]);
      return;
    }

    const latitude = Number(this.areaLat);
    const longitude = Number(this.areaLng);
    const radiusKm = Number(this.areaRadius);

    if (
      !this.areaLat ||
      !this.areaLng ||
      Number.isNaN(latitude) ||
      Number.isNaN(longitude) ||
      Number.isNaN(radiusKm) ||
      radiusKm < 0.5
    ) {
      this.errorMessage = 'Revisa el centro (lat/lng con punto decimal) y el radio (mínimo 0.5 km).';
      return;
    }

    this.persistAreas([{ centerLatitude: latitude, centerLongitude: longitude, radiusKm }]);
  }

  /** Toma el centro de la zona del GPS actual del socio. */
  useMyLocation(): void {
    if (!navigator.geolocation || this.gpsLoading) {
      return;
    }

    this.gpsLoading = true;

    navigator.geolocation.getCurrentPosition(
      (position) =>
        this.zone.run(() => {
          this.gpsLoading = false;
          this.areaLat = position.coords.latitude.toFixed(6);
          this.areaLng = position.coords.longitude.toFixed(6);
        }),
      () =>
        this.zone.run(() => {
          this.gpsLoading = false;
          this.errorMessage = 'No pudimos leer tu ubicación. Ingresa el centro manualmente.';
        }),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  private persistAreas(
    areas: { centerLatitude: number; centerLongitude: number; radiusKm: number }[],
  ): void {
    this.savingArea = true;
    this.errorMessage = '';

    this.api.replaceAreas(areas).subscribe({
      next: (schedule) => {
        this.savingArea = false;
        this.applySchedule(schedule);
        this.flash(
          areas.length
            ? 'Zona de servicio guardada.'
            : 'Zona sin restricción: recibes solicitudes de cualquier punto.',
        );
      },
      error: () => {
        this.savingArea = false;
        this.errorMessage = 'No pudimos guardar la zona de servicio.';
      },
    });
  }

  private applySchedule(schedule: GuideSchedule): void {
    this.days = DAY_LABELS.map((label, weekday) => {
      const slot = schedule.slots.find(
        (item) => item.weekday === weekday && item.isActive !== false,
      );

      return {
        weekday,
        label,
        enabled: Boolean(slot),
        startTime: slot?.startTime ?? '08:00',
        endTime: slot?.endTime ?? '18:00',
      };
    });

    this.blocks = schedule.blocks;

    const area = schedule.areas[0];
    this.areaEnabled = Boolean(area);

    if (area) {
      this.areaLat = String(area.centerLatitude);
      this.areaLng = String(area.centerLongitude);
      this.areaRadius = String(area.radiusKm);
    }
  }

  private flash(message: string): void {
    this.feedback = message;
    setTimeout(() => (this.feedback = ''), 4000);
  }
}
