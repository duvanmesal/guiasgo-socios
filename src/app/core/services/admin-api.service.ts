import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';
import { GuideCertification, GuideProfile } from '../models/domain.models';

export interface AdminListResponse<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ReviewHistoryEntry {
  id: string;
  targetType: 'document' | 'profile';
  targetId: string;
  targetLabel: string;
  reviewerId: string | null;
  reviewerName: string | null;
  previousStatus: string;
  newStatus: string;
  reason: string | null;
  createdAt: string;
}

/** Endpoints del panel de revision (roles admin/support). */
@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  listPendingGuides(
    page = 1,
    limit = 30,
  ): Observable<AdminListResponse<GuideProfile & { email?: string | null }>> {
    const params = new HttpParams().set('page', page).set('limit', limit);

    return this.http.get<AdminListResponse<GuideProfile & { email?: string | null }>>(
      `${this.baseUrl}/admin/guides/pending`,
      { params },
    );
  }

  /** Total global de documentos pendientes de revision. */
  countPendingDocuments(): Observable<number> {
    const params = new HttpParams().set('page', 1).set('limit', 1);

    return this.http
      .get<AdminListResponse<GuideCertification>>(
        `${this.baseUrl}/admin/certifications/pending`,
        { params },
      )
      .pipe(map((response) => response.meta.total));
  }

  /** Auditoria de revisiones (documentos y perfil) de un socio. */
  listReviewHistory(guideId: string): Observable<ReviewHistoryEntry[]> {
    return this.http.get<ReviewHistoryEntry[]>(
      `${this.baseUrl}/admin/guides/${guideId}/review-history`,
    );
  }

  getGuideDetail(guideId: string): Observable<GuideProfile> {
    return this.http.get<GuideProfile>(`${this.baseUrl}/admin/guides/${guideId}`);
  }

  listGuideDocuments(guideId: string): Observable<GuideCertification[]> {
    return this.http.get<GuideCertification[]>(
      `${this.baseUrl}/admin/guides/${guideId}/documents`,
    );
  }

  reviewDocument(
    certificationId: string,
    status: 'approved' | 'rejected',
    rejectionReason?: string,
  ): Observable<GuideCertification> {
    return this.http.patch<GuideCertification>(
      `${this.baseUrl}/certifications/${certificationId}/review`,
      rejectionReason ? { status, rejectionReason } : { status },
    );
  }

  updateGuideVerification(
    guideId: string,
    status: 'approved' | 'rejected',
  ): Observable<GuideProfile> {
    return this.http.patch<GuideProfile>(
      `${this.baseUrl}/admin/guides/${guideId}/verification`,
      { status },
    );
  }

  getDocumentFile(certificationId: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/guides/documents/${certificationId}/file`, {
      responseType: 'blob',
    });
  }
}
