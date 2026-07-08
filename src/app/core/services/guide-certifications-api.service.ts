import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';
import { GuideCertification, GuideDocumentType } from '../models/domain.models';

export interface CreateCertificationInput {
  documentType?: GuideDocumentType;
  type?: string;
  documentUrl: string;
  documentNumber?: string;
  expiresAt?: string;
  issuedBy?: string;
  /** Fecha ISO (yyyy-MM-dd o ISO completo). */
  issuedAt?: string;
}

export interface UploadDocumentInput {
  documentType: GuideDocumentType;
  file: File;
  documentNumber?: string;
  expiresAt?: string;
  issuedBy?: string;
  issuedAt?: string;
}

@Injectable({ providedIn: 'root' })
export class GuideCertificationsApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  /** Flujo legado por enlace externo; se mantiene por compatibilidad. */
  createCertification(input: CreateCertificationInput): Observable<GuideCertification> {
    return this.http.post<GuideCertification>(`${this.baseUrl}/guides/certifications`, input);
  }

  /** Subida real del archivo (PDF/JPG/PNG, max 5 MB). */
  uploadDocument(input: UploadDocumentInput): Observable<GuideCertification> {
    const form = new FormData();
    form.append('file', input.file, input.file.name);
    form.append('documentType', input.documentType);

    if (input.documentNumber) {
      form.append('documentNumber', input.documentNumber);
    }
    if (input.expiresAt) {
      form.append('expiresAt', input.expiresAt);
    }
    if (input.issuedBy) {
      form.append('issuedBy', input.issuedBy);
    }
    if (input.issuedAt) {
      form.append('issuedAt', input.issuedAt);
    }

    return this.http.post<GuideCertification>(`${this.baseUrl}/guides/documents`, form);
  }

  acceptTerms(): Observable<GuideCertification> {
    return this.http.post<GuideCertification>(
      `${this.baseUrl}/guides/documents/accept-terms`,
      {},
    );
  }

  listMyCertifications(): Observable<GuideCertification[]> {
    return this.http.get<GuideCertification[]>(`${this.baseUrl}/guides/certifications/me`);
  }

  /**
   * Descarga el archivo privado de un documento (el interceptor agrega el
   * token; por eso no basta un enlace directo).
   */
  getDocumentFile(certificationId: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/guides/documents/${certificationId}/file`, {
      responseType: 'blob',
    });
  }
}
