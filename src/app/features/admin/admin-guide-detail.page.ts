import { DatePipe, DecimalPipe, NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonSpinner,
  IonText,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import {
  CERTIFICATION_STATUS_LABELS,
  REQUIRED_DOCUMENTS,
  VERIFICATION_STATUS_LABELS,
} from '../../core/constants/catalog.constants';
import { GuideCertification, GuideProfile } from '../../core/models/domain.models';
import { AdminApiService, ReviewHistoryEntry } from '../../core/services/admin-api.service';
import { SessionService } from '../../core/services/session.service';

/**
 * Detalle de un socio para revision: perfil, documentos obligatorios y
 * opcionales, aprobar/rechazar cada documento y el perfil completo.
 */
@Component({
  selector: 'app-admin-guide-detail',
  templateUrl: './admin-guide-detail.page.html',
  styleUrls: ['./admin-guide-detail.page.scss'],
  imports: [
    DatePipe,
    DecimalPipe,
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonSpinner,
    IonText,
    IonTextarea,
    IonTitle,
    IonToolbar,
    NgFor,
    NgIf,
  ],
})
export class AdminGuideDetailPage {
  readonly statusLabels = CERTIFICATION_STATUS_LABELS;
  readonly verificationLabels = VERIFICATION_STATUS_LABELS;

  guide: (GuideProfile & { email?: string | null }) | null = null;
  documents: GuideCertification[] = [];
  history: ReviewHistoryEntry[] = [];
  historyOpen = false;
  loading = false;
  errorMessage = '';

  readonly historyStatusLabels: Record<string, string> = {
    pending: 'Pendiente',
    in_review: 'En revisión',
    approved: 'Aprobado',
    rejected: 'Rechazado',
    suspended: 'Suspendido',
  };

  /** Documento con el formulario de rechazo abierto. */
  rejectingId = '';
  rejectionReason = '';
  actionId = '';
  actionError = '';
  profileAction = '';
  profileError = '';
  viewingId = '';

  private readonly adminApi = inject(AdminApiService);
  private readonly session = inject(SessionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  ionViewWillEnter(): void {
    this.load();
  }

  load(): void {
    const guideId = this.route.snapshot.paramMap.get('id');

    if (!guideId) {
      void this.router.navigate(['/admin'], { replaceUrl: true });
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.adminApi.getGuideDetail(guideId).subscribe({
      next: (guide) => {
        this.guide = guide;
        this.loadDocuments(guide.id);
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'No pudimos cargar el detalle del socio.';
      },
    });

    this.adminApi.listReviewHistory(guideId).subscribe({
      next: (history) => (this.history = history),
      error: () => undefined,
    });
  }

  toggleHistory(): void {
    this.historyOpen = !this.historyOpen;
  }

  requiredDocuments(): GuideCertification[] {
    return this.documents.filter((doc) => doc.isRequired);
  }

  optionalDocuments(): GuideCertification[] {
    return this.documents.filter((doc) => !doc.isRequired);
  }

  /** Tipos obligatorios que aun no tienen documento aprobado. */
  missingRequired(): string[] {
    return REQUIRED_DOCUMENTS.filter(
      (def) =>
        !this.documents.some(
          (doc) => doc.documentType === def.type && doc.status === 'approved',
        ),
    ).map((def) => def.label);
  }

  canApproveProfile(): boolean {
    return this.missingRequired().length === 0;
  }

  canDecideProfile(): boolean {
    return this.session.activeRole() === 'admin';
  }

  approveDocument(doc: GuideCertification): void {
    this.runDocumentAction(doc.id, () => this.adminApi.reviewDocument(doc.id, 'approved'));
  }

  openReject(doc: GuideCertification): void {
    this.rejectingId = doc.id;
    this.rejectionReason = '';
    this.actionError = '';
  }

  cancelReject(): void {
    this.rejectingId = '';
    this.rejectionReason = '';
  }

  confirmReject(doc: GuideCertification): void {
    if (this.rejectionReason.trim().length < 5) {
      this.actionError = 'Escribe el motivo del rechazo (minimo 5 caracteres).';
      return;
    }

    this.runDocumentAction(doc.id, () =>
      this.adminApi.reviewDocument(doc.id, 'rejected', this.rejectionReason.trim()),
    );
  }

  updateProfile(status: 'approved' | 'rejected'): void {
    if (!this.guide || this.profileAction || !this.canDecideProfile()) {
      return;
    }

    this.profileAction = status;
    this.profileError = '';

    this.adminApi.updateGuideVerification(this.guide.id, status).subscribe({
      next: () => {
        this.profileAction = '';
        this.load();
      },
      error: (error: unknown) => {
        this.profileAction = '';
        this.profileError =
          error instanceof HttpErrorResponse && error.status === 409
            ? 'Faltan documentos obligatorios aprobados para aprobar este perfil.'
            : 'No pudimos actualizar el perfil. Intenta de nuevo.';
      },
    });
  }

  viewDocument(doc: GuideCertification): void {
    if (doc.fileUrl) {
      this.viewingId = doc.id;
      this.adminApi.getDocumentFile(doc.id).subscribe({
        next: (blob) => {
          this.viewingId = '';
          window.open(URL.createObjectURL(blob), '_blank', 'noopener');
        },
        error: () => {
          this.viewingId = '';
        },
      });
      return;
    }

    if (doc.documentUrl) {
      window.open(doc.documentUrl, '_blank', 'noopener');
    }
  }

  canView(doc: GuideCertification): boolean {
    return Boolean(doc.fileUrl || doc.documentUrl);
  }

  statusClass(status: string | undefined): string {
    return status === 'approved'
      ? 'is-approved'
      : status === 'rejected'
        ? 'is-rejected'
        : 'is-pending';
  }

  private loadDocuments(guideId: string): void {
    this.adminApi.listGuideDocuments(guideId).subscribe({
      next: (documents) => {
        this.documents = documents;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'No pudimos cargar los documentos del socio.';
      },
    });
  }

  private runDocumentAction(
    documentId: string,
    action: () => ReturnType<AdminApiService['reviewDocument']>,
  ): void {
    if (this.actionId) {
      return;
    }

    this.actionId = documentId;
    this.actionError = '';

    action().subscribe({
      next: () => {
        this.actionId = '';
        this.rejectingId = '';
        this.rejectionReason = '';
        this.load();
      },
      error: () => {
        this.actionId = '';
        this.actionError = 'No pudimos actualizar el documento. Intenta de nuevo.';
      },
    });
  }
}
