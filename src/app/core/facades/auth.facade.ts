import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { AuthApiService, AuthResponse, RegisterInput } from '../services/auth-api.service';
import { SessionService } from '../services/session.service';

@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly authApi = inject(AuthApiService);
  private readonly session = inject(SessionService);

  login(email: string, password: string): Observable<AuthResponse> {
    return this.authApi.login(email, password).pipe(tap((response) => this.session.setSession(response)));
  }

  register(input: RegisterInput): Observable<AuthResponse> {
    return this.authApi.register(input).pipe(tap((response) => this.session.setSession(response)));
  }

  refresh(refreshToken: string): Observable<AuthResponse> {
    return this.authApi.refresh(refreshToken).pipe(tap((response) => this.session.setSession(response)));
  }

  logout(): Observable<void> {
    return this.authApi
      .logout(this.session.refreshToken())
      .pipe(tap(() => this.session.clear()));
  }
}
