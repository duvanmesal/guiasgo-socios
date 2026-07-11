import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';

/** Parada de la ruta estructurada, en el orden del recorrido. */
export interface ExperienceStop {
  id: string;
  order: number;
  title: string;
  description: string | null;
  latitude: number;
  longitude: number;
  estimatedMinutes: number | null;
  imageUrl: string | null;
  isActive: boolean;
}

/** Subconjunto del detalle publico que necesita el socio en operacion. */
export interface ExperienceDetail {
  id: string;
  title: string;
  city: string;
  startPoint: string;
  stopCount: number;
  routeMinutes: number | null;
  stops?: ExperienceStop[];
}

/** Vista de administracion del catalogo de experiencias. */
export interface AdminExperience {
  id: string;
  title: string;
  city: string;
  specialty: string;
  isActive: boolean;
  stopCount: number;
  routeMinutes: number | null;
}

export interface ExperienceStopPayload {
  title: string;
  description?: string;
  latitude: number;
  longitude: number;
  estimatedMinutes?: number;
  imageUrl?: string;
  isActive?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ExperiencesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** Detalle publico de la experiencia (incluye la ruta de paradas). */
  getById(id: string): Observable<ExperienceDetail> {
    return this.http.get<ExperienceDetail>(`${this.baseUrl}/experiences/${id}`);
  }

  /* --- Administracion de rutas (rol admin) --- */

  listAdmin(): Observable<AdminExperience[]> {
    return this.http.get<AdminExperience[]>(`${this.baseUrl}/admin/experiences`);
  }

  listStops(experienceId: string): Observable<ExperienceStop[]> {
    return this.http.get<ExperienceStop[]>(
      `${this.baseUrl}/admin/experiences/${experienceId}/stops`,
    );
  }

  addStop(experienceId: string, payload: ExperienceStopPayload): Observable<ExperienceStop> {
    return this.http.post<ExperienceStop>(
      `${this.baseUrl}/admin/experiences/${experienceId}/stops`,
      payload,
    );
  }

  updateStop(
    experienceId: string,
    stopId: string,
    payload: Partial<ExperienceStopPayload>,
  ): Observable<ExperienceStop> {
    return this.http.patch<ExperienceStop>(
      `${this.baseUrl}/admin/experiences/${experienceId}/stops/${stopId}`,
      payload,
    );
  }

  deleteStop(experienceId: string, stopId: string): Observable<void> {
    return this.http.delete<void>(
      `${this.baseUrl}/admin/experiences/${experienceId}/stops/${stopId}`,
    );
  }

  reorderStops(experienceId: string, stopIds: string[]): Observable<ExperienceStop[]> {
    return this.http.patch<ExperienceStop[]>(
      `${this.baseUrl}/admin/experiences/${experienceId}/stops/reorder`,
      { stopIds },
    );
  }
}
