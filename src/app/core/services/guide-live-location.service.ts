import { inject, Injectable, NgZone } from '@angular/core';

import { LocationsApiService } from './locations-api.service';

/** Milisegundos minimos entre publicaciones (evita saturar la API). */
const PUBLISH_THROTTLE_MS = 5000;

/**
 * Publica la posicion GPS real del guia mientras hay un servicio activo
 * (aceptado → en curso), para que el turista lo vea moverse en el mapa.
 * Degrada en silencio si el navegador no da permiso de ubicacion.
 */
@Injectable({ providedIn: 'root' })
export class GuideLiveLocationService {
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
