import { NgFor, NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, EventEmitter, inject, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonSpinner,
  IonText,
} from '@ionic/angular/standalone';

import {
  CERTIFICATION_STATUS_LABELS,
  DocumentTypeDef,
  OPTIONAL_DOCUMENTS,
  REQUIRED_DOCUMENTS,
} from '../../../core/constants/catalog.constants';
import { GuideCertification, GuideDocumentType } from '../../../core/models/domain.models';
import { GuideCertificationsApiService } from '../../../core/services/guide-certifications-api.service';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

/**
 * Checklist documental del socio: documentos obligatorios (identidad,
 * tarjeta profesional, foto, terminos) y opcionales, con subida real de
 * archivos PDF/JPG/PNG contra la API.
 */
@Component({
  selector: 'app-certification-manager',
  templateUrl: './certification-manager.component.html',
  styleUrls: ['./certification-manager.component.scss'],
  imports: [
    FormsModule,
    IonButton,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonSpinner,
    IonText,
    NgFor,
    NgIf,
  ],
})
export class CertificationManagerComponent {
  @Output() documentsChange = new EventEmitter<GuideCertification[]>();
  @ViewChild('fileInput') fileInput?: ElementRef<HTMLInputElement>;

  readonly requiredDefs = REQUIRED_DOCUMENTS;
  readonly optionalDefs = OPTIONAL_DOCUMENTS;
  readonly statusLabels = CERTIFICATION_STATUS_LABELS;

  documents: GuideCertification[] = [];
  loading = false;
  loadError = '';

  /** Fila con el formulario de subida abierto. */
  activeDef: DocumentTypeDef | null = null;
  selectedFile: File | null = null;
  documentNumber = '';
  expiresAt = '';
  saving = false;
  submitError = '';

  acceptingTerms = false;
  termsError = '';
  viewingId = '';

  readonly today = new Date().toISOString().slice(0, 10);

  private readonly certificationsApi = inject(GuideCertificationsApiService);

  load(): void {
    this.loading = true;
    this.loadError = '';

    this.certificationsApi.listMyCertifications().subscribe({
      next: (documents) => {
        this.documents = documents;
        this.loading = false;
        this.documentsChange.emit(documents);
      },
      error: () => {
        this.loading = false;
        this.loadError = 'No pudimos cargar tus documentos. Vuelve a intentar.';
      },
    });
  }

  docFor(type: GuideDocumentType): GuideCertification | undefined {
    return this.documents.find((doc) => doc.documentType === type);
  }

  approvedRequiredCount(): number {
    return this.requiredDefs.filter((def) => this.docFor(def.type)?.status === 'approved').length;
  }

  /** Obligatorios ya enviados (pendientes o aprobados). */
  sentRequiredCount(): number {
    return this.requiredDefs.filter((def) => {
      const doc = this.docFor(def.type);
      return doc && doc.status !== 'rejected';
    }).length;
  }

  openForm(def: DocumentTypeDef): void {
    this.activeDef = def;
    this.selectedFile = null;
    this.submitError = '';
    const doc = this.docFor(def.type);
    this.documentNumber = doc?.documentNumber ?? '';
    this.expiresAt = doc?.expiresAt?.slice(0, 10) ?? '';
  }

  closeForm(): void {
    this.activeDef = null;
    this.selectedFile = null;
    this.submitError = '';
  }

  pickFile(): void {
    this.fileInput?.nativeElement.click();
  }

  onFileChosen(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = '';
    this.submitError = '';

    if (!file) {
      return;
    }

    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
      this.submitError = 'Formato no permitido. Sube un PDF, JPG o PNG.';
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      this.submitError = 'El archivo supera el limite de 5 MB.';
      return;
    }

    this.selectedFile = file;
  }

  submitUpload(): void {
    const def = this.activeDef;

    if (!def || this.saving) {
      return;
    }

    if (!this.selectedFile) {
      this.submitError = 'Selecciona el archivo del documento.';
      return;
    }

    if (def.needsNumber && this.documentNumber.trim().length < 4) {
      this.submitError = 'Escribe el numero del documento.';
      return;
    }

    if (this.expiresAt && this.expiresAt <= this.today) {
      this.submitError = 'La fecha de vencimiento debe ser futura.';
      return;
    }

    this.saving = true;
    this.submitError = '';

    this.certificationsApi
      .uploadDocument({
        documentType: def.type,
        file: this.selectedFile,
        documentNumber: this.documentNumber.trim() || undefined,
        expiresAt: this.expiresAt || undefined,
      })
      .subscribe({
        next: () => {
          this.saving = false;
          this.closeForm();
          this.load();
        },
        error: (error: unknown) => {
          this.saving = false;
          this.submitError = this.uploadErrorMessage(error);
        },
      });
  }

  acceptTerms(): void {
    if (this.acceptingTerms) {
      return;
    }

    this.acceptingTerms = true;
    this.termsError = '';

    this.certificationsApi.acceptTerms().subscribe({
      next: () => {
        this.acceptingTerms = false;
        this.load();
      },
      error: () => {
        this.acceptingTerms = false;
        this.termsError = 'No pudimos registrar la aceptacion. Intenta de nuevo.';
      },
    });
  }

  /** Abre el archivo privado (con token) o el enlace legado. */
  viewDocument(doc: GuideCertification): void {
    if (doc.fileUrl) {
      this.viewingId = doc.id;
      this.certificationsApi.getDocumentFile(doc.id).subscribe({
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

  canView(doc: GuideCertification | undefined): boolean {
    return Boolean(doc && (doc.fileUrl || doc.documentUrl));
  }

  statusClass(status: string | undefined): string {
    return status === 'approved'
      ? 'is-approved'
      : status === 'rejected'
        ? 'is-rejected'
        : status === 'pending'
          ? 'is-pending'
          : 'is-missing';
  }

  statusLabel(doc: GuideCertification | undefined): string {
    return doc ? this.statusLabels[doc.status] : 'Falta';
  }

  actionLabel(def: DocumentTypeDef): string {
    const doc = this.docFor(def.type);

    if (!doc) {
      return 'Subir';
    }

    return doc.status === 'rejected' ? 'Volver a subir' : 'Reemplazar';
  }

  private uploadErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 400) {
        const message = String(
          (error.error as { message?: string | string[] })?.message ?? '',
        );

        if (message.includes('file type') || message.includes('Unsupported')) {
          return 'Formato no permitido. Sube un PDF, JPG o PNG.';
        }
        if (message.includes('5 MB')) {
          return 'El archivo supera el limite de 5 MB.';
        }

        return 'Revisa los datos del documento e intenta de nuevo.';
      }

      if (error.status === 404) {
        return 'Primero debes crear tu perfil de guia.';
      }

      if (error.status === 413) {
        return 'El archivo supera el limite de 5 MB.';
      }
    }

    return 'No pudimos subir el documento. Intenta de nuevo.';
  }
}
