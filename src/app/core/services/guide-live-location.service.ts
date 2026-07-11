import { inject, Injectable, NgZone, signal } from '@angular/core';

import { LocationsApiService } from './locations-api.service';

/** Milisegundos minimos entre publicaciones (evita saturar la API). */
const PUBLISH_THROTTLE_MS = 5000;

/** Ultima lectura local del GPS del socio (para el mapa operativo). */
export interface LivePosition {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  recordedAt: number;
}

/**
 * Publica la posicion GPS real del guia mientras hay un servicio activo
 * (aceptado → en curso), para que el turista lo vea moverse en el mapa.
 * Degrada en silencio si el navegador no da permiso de ubicacion.
 */
@Injectable({ providedIn: 'root' })
export class GuideLiveLocationService {
  /** Posicion local en vivo: se actualiza en cada lectura, sin throttle. */
  readonly position = signal<LivePosition | null>(null);

  private watchId: number | null = null;
  private lastPublishAt = 0;

  private readonly locationsApi = inject(LocationsApiService);
  private readonly zone = inject(NgZone);

  start(): void {
    if (this.watchId !== null || !navigator.geolocation) {
      return;
    }

    this.watchId = navigator.geolocation.watchPosition(
      (position) => this.publish(position),
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
  }

  stop(): void {
    if (this.watchId !== null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  }

  private publish(position: GeolocationPosition): void {
    this.zone.run(() =>
      this.position.set({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy ?? null,
        recordedAt: Date.now(),
      }),
    );

    const now = Date.now();

    if (now - this.lastPublishAt < PUBLISH_THROTTLE_MS) {
      return;
    }

    this.lastPublishAt = now;

    this.zone.run(() => {
      this.locationsApi
        .updateMyLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy ?? undefined,
          source: 'gps',
        })
        .subscribe({ error: () => undefined });
    });
  }
}
