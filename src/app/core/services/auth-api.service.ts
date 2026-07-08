import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';
import { User, UserRole } from '../models/domain.models';

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterInput {
  firstName: string;
  middleName?: string;
  firstLastName: string;
  secondLastName: string;
  email: string;
  password: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
  initialRole: UserRole;
}

@Injectable({ providedIn: 'root' })
export class AuthApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/login`, { email, password });
  }

  register(input: RegisterInput): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/register`, input);
  }

  refresh(refreshToken: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/auth/refresh`, { refreshToken });
  }

  logout(refreshToken: string | null): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/auth/logout`, { refreshToken });
  }

  selectRole(role: UserRole): Observable<{ user: User; accessToken: string }> {
    return this.http.post<{ user: User; accessToken: string }>(`${this.baseUrl}/auth/select-role`, { role });
  }
}
