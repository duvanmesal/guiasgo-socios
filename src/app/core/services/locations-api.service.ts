import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';

export interface LocationResponse {
  id: string;
  userId: string;
  latitude: number;
  longitude: number;
  accuracy: number | null;
  source: string;
  updatedAt: string;
}

export interface UpdateLocationInput {
  latitude: number;
  longitude: number;
  accuracy?: number;
  source?: 'mock' | 'gps';
}

@Injectable({ providedIn: 'root' })
export class LocationsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** Publica la ubicacion del guia (visible para el turista del servicio). */
  updateMyLocation(input: UpdateLocationInput): Observable<LocationResponse> {
    return this.http.patch<LocationResponse>(`${this.baseUrl}/locations/me`, input);
  }
}
