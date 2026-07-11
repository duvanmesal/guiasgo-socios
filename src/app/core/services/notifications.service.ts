import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

import { API_BASE_URL } from '../config/app-config';
import { RealtimeService } from './realtime.service';

/** Notificacion del centro in-app. */
export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  deepLink: string | null;
  payload: unknown;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationsList {
  items: AppNotification[];
  unreadCount: number;
}

/**
 * Centro de notificaciones: REST + contador de no leidas en vivo. El badge
 * sube con cada notification:new del socket y se sincroniza al listar.
 */
@Injectable({ providedIn: 'root' })
export class NotificationsService {
  readonly unreadCount = signal(0);

  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private bound = false;

  constructor(private readonly realtime: RealtimeService) {}

  /** Engancha el badge al socket; idempotente. */
  bind(): void {
    if (this.bound) {
      return;
    }

    this.bound = true;
    this.realtime.notification$.subscribe(() =>
      this.unreadCount.update((count) => count + 1),
    );
  }

  list(): Observable<NotificationsList> {
    return this.http
      .get<NotificationsList>(`${this.baseUrl}/notifications`)
      .pipe(tap((response) => this.unreadCount.set(response.unreadCount)));
  }

  markRead(id: string): Observable<AppNotification> {
    return this.http
      .patch<AppNotification>(`${this.baseUrl}/notifications/${id}/read`, {})
      .pipe(tap(() => this.unreadCount.update((count) => Math.max(0, count - 1))));
  }

  markAllRead(): Observable<{ updated: number }> {
    return this.http
      .patch<{ updated: number }>(`${this.baseUrl}/notifications/read-all`, {})
      .pipe(tap(() => this.unreadCount.set(0)));
  }
}
