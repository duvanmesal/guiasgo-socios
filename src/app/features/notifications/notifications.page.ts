import { DatePipe, NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import {
  AppNotification,
  NotificationsService,
} from '../../core/services/notifications.service';

/** Centro de notificaciones in-app del socio. */
@Component({
  selector: 'app-notifications',
  templateUrl: './notifications.page.html',
  styleUrls: ['./notifications.page.scss'],
  imports: [
    DatePipe,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonTitle,
    IonToolbar,
    NgFor,
    NgIf,
  ],
})
export class NotificationsPage {
  readonly notifications = inject(NotificationsService);
  private readonly router = inject(Router);

  items: AppNotification[] = [];
  loading = false;
  errorMessage = '';
  clearing = false;

  ionViewWillEnter(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.notifications.list().subscribe({
      next: (response) => {
        this.items = response.items;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'No pudimos cargar tus notificaciones.';
      },
    });
  }

  /** Abrir marca como leida y navega al destino si lo tiene. */
  open(notification: AppNotification): void {
    if (!notification.readAt) {
      notification.readAt = new Date().toISOString();
      this.notifications.markRead(notification.id).subscribe({ error: () => undefined });
    }

    if (notification.deepLink) {
      void this.router.navigateByUrl(notification.deepLink);
    }
  }

  markAll(): void {
    if (this.clearing) {
      return;
    }

    this.clearing = true;

    this.notifications.markAllRead().subscribe({
      next: () => {
        this.clearing = false;
        const now = new Date().toISOString();
        this.items = this.items.map((item) => ({ ...item, readAt: item.readAt ?? now }));
      },
      error: () => (this.clearing = false),
    });
  }

  hasUnread(): boolean {
    return this.items.some((item) => !item.readAt);
  }
}
