import { NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { VERIFICATION_STATUS_LABELS } from '../../core/constants/catalog.constants';
import { AuthFacade } from '../../core/facades/auth.facade';
import { GuideProfile } from '../../core/models/domain.models';
import { AdminApiService } from '../../core/services/admin-api.service';
import { SessionService } from '../../core/services/session.service';

/** Lista de socios pendientes o en revision para el equipo de operaciones. */
@Component({
  selector: 'app-admin-guides',
  templateUrl: './admin-guides.page.html',
  styleUrls: ['./admin-guides.page.scss'],
  imports: [
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonText,
    IonTitle,
    IonToolbar,
    NgFor,
    NgIf,
    RouterLink,
  ],
})
export class AdminGuidesPage {
  readonly session = inject(SessionService);
  readonly statusLabels = VERIFICATION_STATUS_LABELS;

  guides: GuideProfile[] = [];
  loading = false;
  errorMessage = '';
  loggingOut = false;

  private readonly adminApi = inject(AdminApiService);
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);

  ionViewWillEnter(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.adminApi.listPendingGuides().subscribe({
      next: (response) => {
        this.guides = response.items;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'No pudimos cargar los socios en revision.';
      },
    });
  }

  statusClass(status: string | undefined): string {
    return status === 'approved'
      ? 'is-approved'
      : status === 'rejected'
        ? 'is-rejected'
        : 'is-pending';
  }

  logout(): void {
    if (this.loggingOut) {
      return;
    }

    this.loggingOut = true;

    this.auth.logout().subscribe({
      next: () => this.exit(),
      error: () => {
        this.session.clear();
        this.exit();
      },
    });
  }

  private exit(): void {
    this.loggingOut = false;
    void this.router.navigate(['/auth/login'], { replaceUrl: true });
  }
}
