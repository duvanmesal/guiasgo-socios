import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';

export interface AvailabilitySlot {
  id?: string;
  weekday: number;
  startTime: string;
  endTime: string;
  isActive?: boolean;
}

export interface UnavailableBlock {
  id: string;
  startsAt: string;
  endsAt: string;
  reason: string | null;
}

export interface ServiceArea {
  id?: string;
  cityId?: string | null;
  centerLatitude: number;
  centerLongitude: number;
  radiusKm: number;
}

export interface GuideSchedule {
  slots: AvailabilitySlot[];
  blocks: UnavailableBlock[];
  areas: ServiceArea[];
}

/** Agenda avanzada del socio: horario semanal, bloqueos y zona de servicio. */
@Injectable({ providedIn: 'root' })
export class GuideScheduleApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  get(): Observable<GuideSchedule> {
    return this.http.get<GuideSchedule>(`${this.baseUrl}/guides/me/schedule`);
  }

  replaceSlots(slots: AvailabilitySlot[]): Observable<GuideSchedule> {
    return this.http.put<GuideSchedule>(`${this.baseUrl}/guides/me/schedule/slots`, {
      slots: slots.map(({ weekday, startTime, endTime, isActive }) => ({
        weekday,
        startTime,
        endTime,
        isActive,
      })),
    });
  }

  addBlock(input: { startsAt: string; endsAt: string; reason?: string }): Observable<GuideSchedule> {
    return this.http.post<GuideSchedule>(`${this.baseUrl}/guides/me/schedule/blocks`, input);
  }

  removeBlock(id: string): Observable<GuideSchedule> {
    return this.http.delete<GuideSchedule>(`${this.baseUrl}/guides/me/schedule/blocks/${id}`);
  }

  replaceAreas(areas: ServiceArea[]): Observable<GuideSchedule> {
    return this.http.put<GuideSchedule>(`${this.baseUrl}/guides/me/schedule/areas`, {
      areas: areas.map(({ cityId, centerLatitude, centerLongitude, radiusKm }) => ({
        cityId: cityId ?? undefined,
        centerLatitude,
        centerLongitude,
        radiusKm,
      })),
    });
  }
}
