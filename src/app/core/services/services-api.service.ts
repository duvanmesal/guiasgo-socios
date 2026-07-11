import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';
import {
  ServiceMessage,
  ServiceRequest,
  ServiceStatus,
  VerifyArrivalPayload,
} from '../models/domain.models';

export interface PaginatedResponse<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

@Injectable({ providedIn: 'root' })
export class ServicesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  listMine(
    status?: ServiceStatus,
    page = 1,
    limit = 20,
  ): Observable<PaginatedResponse<ServiceRequest>> {
    let params = new HttpParams().set('page', page).set('limit', limit);

    if (status) {
      params = params.set('status', status);
    }

    return this.http.get<PaginatedResponse<ServiceRequest>>(`${this.baseUrl}/services/me`, { params });
  }

  getById(id: string): Observable<ServiceRequest> {
    return this.http.get<ServiceRequest>(`${this.baseUrl}/services/${id}`);
  }

  accept(id: string): Observable<ServiceRequest> {
    return this.http.patch<ServiceRequest>(`${this.baseUrl}/services/${id}/accept`, {});
  }

  reject(id: string, reason?: string): Observable<ServiceRequest> {
    return this.http.patch<ServiceRequest>(`${this.baseUrl}/services/${id}/reject`, reason ? { reason } : {});
  }

  /* --- Avance operativo del servicio (solo el guia asignado) --- */

  markOnWay(id: string): Observable<ServiceRequest> {
    return this.http.patch<ServiceRequest>(`${this.baseUrl}/services/${id}/on-way`, {});
  }

  /** Llegada verificada (PIN del turista + GPS): pasa a meeting_point. */
  verifyArrival(id: string, payload: VerifyArrivalPayload): Observable<ServiceRequest> {
    return this.http.patch<ServiceRequest>(`${this.baseUrl}/services/${id}/verify-arrival`, payload);
  }

  start(id: string): Observable<ServiceRequest> {
    return this.http.patch<ServiceRequest>(`${this.baseUrl}/services/${id}/start`, {});
  }

  /** Marca la parada actual de la ruta de la experiencia (in_progress). */
  setCurrentStop(id: string, order: number): Observable<ServiceRequest> {
    return this.http.patch<ServiceRequest>(`${this.baseUrl}/services/${id}/current-stop`, { order });
  }

  /** Historial de mensajes rapidos (leerlos marca los del turista como leidos). */
  listMessages(id: string): Observable<ServiceMessage[]> {
    return this.http.get<ServiceMessage[]>(`${this.baseUrl}/services/${id}/messages`);
  }

  /** Envia un mensaje del catalogo cerrado del guia. */
  sendQuickMessage(id: string, code: string): Observable<ServiceMessage> {
    return this.http.post<ServiceMessage>(`${this.baseUrl}/services/${id}/messages/quick`, { code });
  }

  complete(id: string, routeSummary?: string): Observable<ServiceRequest> {
    return this.http.patch<ServiceRequest>(
      `${this.baseUrl}/services/${id}/complete`,
      routeSummary ? { routeSummary } : {},
    );
  }

  cancel(id: string, reason: string, notes?: string): Observable<ServiceRequest> {
    return this.http.patch<ServiceRequest>(`${this.baseUrl}/services/${id}/cancel`, {
      reason,
      notes,
    });
  }
}
