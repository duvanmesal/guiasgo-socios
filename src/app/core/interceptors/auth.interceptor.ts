import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';
import { AuthFacade } from '../facades/auth.facade';
import { SessionService } from '../services/session.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionService);
  const auth = inject(AuthFacade);
  const router = inject(Router);
  const apiBaseUrl = inject(API_BASE_URL);
  const token = session.accessToken();
  const isApiRequest = req.url.startsWith(apiBaseUrl);
  const isAuthRequest =
    req.url.includes('/auth/login') ||
    req.url.includes('/auth/register') ||
    req.url.includes('/auth/refresh');
  const authorizedReq =
    token && isApiRequest && !isAuthRequest
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req;

  return next(authorizedReq).pipe(
    catchError((error: unknown) => {
      if (
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        isApiRequest &&
        !isAuthRequest
      ) {
        const refreshToken = session.refreshToken();

        if (!refreshToken) {
          session.clear();
          void router.navigate(['/auth/login']);
          return throwError(() => error);
        }

        return auth.refresh(refreshToken).pipe(
          switchMap((response) => {
            return next(
              req.clone({
                setHeaders: { Authorization: `Bearer ${response.accessToken}` },
              }),
            );
          }),
          catchError((refreshError: unknown) => {
            session.clear();
            void router.navigate(['/auth/login']);
            return throwError(() => refreshError);
          }),
        );
      }

      return throwError(() => error);
    }),
  );
};
