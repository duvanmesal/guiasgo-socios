import { NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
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

type StatusFilter = 'all' | 'pending' | 'in_review';

/** Lista de socios pendientes o en revision para el equipo de operaciones. */
@Component({
  selector: 'app-admin-guides',
  templateUrl: './admin-guides.page.html',
  styleUrls: ['./admin-guides.page.scss'],
  imports: [
    FormsModule,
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

  guides: (GuideProfile & { email?: string | null })[] = [];
  pendingDocumentsTotal = 0;
  loading = false;
  errorMessage = '';
  loggingOut = false;

  statusFilter: StatusFilter = 'all';
  searchTerm = '';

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

    this.adminApi.countPendingDocuments().subscribe({
      next: (total) => (this.pendingDocumentsTotal = total),
      error: () => undefined,
    });
  }

  setFilter(filter: StatusFilter): void {
    this.statusFilter = filter;
  }

  /** Filtro por estado + busqueda por nombre, correo o ciudad. */
  filteredGuides(): (GuideProfile & { email?: string | null })[] {
    const term = this.searchTerm.trim().toLowerCase();

    return this.guides.filter((guide) => {
      if (this.statusFilter !== 'all' && guide.verificationStatus !== this.statusFilter) {
        return false;
      }

      if (!term) {
        return true;
      }

      return [guide.fullName, guide.email, guide.city]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }

  countFor(filter: StatusFilter): number {
    if (filter === 'all') {
      return this.guides.length;
    }

    return this.guides.filter((guide) => guide.verificationStatus === filter).length;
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
