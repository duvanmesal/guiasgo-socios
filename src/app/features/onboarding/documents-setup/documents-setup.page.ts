import { NgIf } from '@angular/common';
import { Component, inject, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent } from '@ionic/angular/standalone';

import { REQUIRED_DOCUMENTS } from '../../../core/constants/catalog.constants';
import { GuideCertification } from '../../../core/models/domain.models';
import { CertificationManagerComponent } from '../../../shared/components/certification-manager/certification-manager.component';
import { OnboardingStepsComponent } from '../../../shared/components/onboarding-steps/onboarding-steps.component';

@Component({
  selector: 'app-documents-setup',
  templateUrl: './documents-setup.page.html',
  styleUrls: ['./documents-setup.page.scss'],
  imports: [CertificationManagerComponent, IonButton, IonContent, NgIf, OnboardingStepsComponent],
})
export class DocumentsSetupPage {
  @ViewChild(CertificationManagerComponent) certManager?: CertificationManagerComponent;

  requiredComplete = false;

  private readonly router = inject(Router);

  ionViewWillEnter(): void {
    this.certManager?.load();
  }

  onDocumentsChange(documents: GuideCertification[]): void {
    const sentTypes = new Set(
      documents
        .filter((doc) => doc.isRequired && doc.status !== 'rejected')
        .map((doc) => doc.documentType),
    );

    this.requiredComplete = sentTypes.size >= REQUIRED_DOCUMENTS.length;
  }

  continue(): void {
    void this.router.navigate(['/onboarding/review'], { replaceUrl: true });
  }
}
