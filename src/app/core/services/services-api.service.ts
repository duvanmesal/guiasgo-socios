import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';
import { ServiceRequest, ServiceStatus } from '../models/domain.models';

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

  accept(id: string): Observable<ServiceRequest> {
    return this.http.patch<ServiceRequest>(`${this.baseUrl}/services/${id}/accept`, {});
  }

  reject(id: string, reason?: string): Observable<ServiceRequest> {
    return this.http.patch<ServiceRequest>(`${this.baseUrl}/services/${id}/reject`, reason ? { reason } : {});
  }
}
