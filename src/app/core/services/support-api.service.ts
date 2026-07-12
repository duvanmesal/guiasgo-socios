import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';
import { ServiceRequest } from '../models/domain.models';

export interface SupportEvent {
  id: string;
  type: string;
  actorId: string | null;
  payload: unknown;
  createdAt: string;
}

export interface SupportTimeline {
  service: ServiceRequest;
  events: SupportEvent[];
  messages: {
    id: string;
    senderRole: 'tourist' | 'guide';
    code: string;
    body: string;
    createdAt: string;
  }[];
  locations: {
    latitude: number;
    longitude: number;
    accuracy: number | null;
    recordedAt: string;
  }[];
}

/** Panel operativo de soporte (admin/support). */
@Injectable({ providedIn: 'root' })
export class SupportApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  listActiveServices(): Observable<ServiceRequest[]> {
    return this.http.get<ServiceRequest[]>(`${this.baseUrl}/admin/services/active`);
  }

  getTimeline(serviceId: string): Observable<SupportTimeline> {
    return this.http.get<SupportTimeline>(
      `${this.baseUrl}/admin/services/${serviceId}/timeline`,
    );
  }
}
