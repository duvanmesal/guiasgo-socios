import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';
import { GuideProfile } from '../models/domain.models';

export interface CreateGuideProfileInput {
  bio: string;
  city: string;
  languages: string[];
  specialties: string[];
  hourlyRate: number;
  supportsHourly?: boolean;
  supportsRoute?: boolean;
  yearsExperience?: number;
  latitude?: number;
  longitude?: number;
}

export type UpdateGuideProfileInput = Partial<CreateGuideProfileInput>;

@Injectable({ providedIn: 'root' })
export class GuidesApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  createProfile(input: CreateGuideProfileInput): Observable<GuideProfile> {
    return this.http.post<GuideProfile>(`${this.baseUrl}/guides/profile`, input);
  }

  getMyProfile(): Observable<GuideProfile> {
    return this.http.get<GuideProfile>(`${this.baseUrl}/guides/me`);
  }

  updateMyProfile(input: UpdateGuideProfileInput): Observable<GuideProfile> {
    return this.http.patch<GuideProfile>(`${this.baseUrl}/guides/me`, input);
  }

  updateAvailability(isAvailable: boolean): Observable<GuideProfile> {
    return this.http.patch<GuideProfile>(`${this.baseUrl}/guides/availability`, {
      isAvailable,
    });
  }
}
