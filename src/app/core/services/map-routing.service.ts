import { Injectable } from '@angular/core';

export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface MapRoute {
  points: RoutePoint[];
  distanceKm: number;
  durationMin: number;
  source: 'osrm' | 'fallback';
}

/**
 * Ruta estimada del socio hacia el punto de encuentro (OSRM publico, driving).
 * Si el servicio externo falla, degrada a una polilinea aproximada con
 * distancia/ETA heuristicos para que el mapa nunca quede vacio.
 */
@Injectable({ providedIn: 'root' })
export class MapRoutingService {
  async buildRouteToPoint(start: RoutePoint, end: RoutePoint): Promise<MapRoute> {
    try {
      const url = new URL(
        `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}`,
      );
      url.searchParams.set('overview', 'full');
      url.searchParams.set('geometries', 'geojson');
      url.searchParams.set('steps', 'false');

      const response = await fetch(url.toString());

      if (!response.ok) {
        throw new Error(`OSRM request failed with ${response.status}`);
      }

      const payload = await response.json();
      const route = payload?.routes?.[0];
      const coordinates: [number, number][] | undefined = route?.geometry?.coordinates;

      if (!route || !Array.isArray(coordinates) || !coordinates.length) {
        throw new Error('OSRM route missing geometry');
      }

      return {
        points: coordinates.map(([lng, lat]) => ({ lat, lng })),
        distanceKm: Number(route.distance) / 1000,
        durationMin: Number(route.duration) / 60,
        source: 'osrm',
      };
    } catch {
      return this.fallbackRoute(start, end);
    }
  }

  private fallbackRoute(start: RoutePoint, end: RoutePoint): MapRoute {
    const midLat = (start.lat + end.lat) / 2 + 0.0045;
    const midLng = (start.lng + end.lng) / 2 + 0.0045;

    const latDelta = Math.abs(end.lat - start.lat);
    const lngDelta = Math.abs(end.lng - start.lng);
    const distanceKm = Math.max(0.8, Math.sqrt(latDelta * latDelta + lngDelta * lngDelta) * 111.2 * 1.18);

    return {
      points: [
        { lat: start.lat, lng: start.lng },
        { lat: midLat, lng: midLng },
        { lat: end.lat, lng: end.lng },
      ],
      distanceKm,
      durationMin: Math.max(6, distanceKm / 0.32),
      source: 'fallback',
    };
  }
}
