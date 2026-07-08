import { CurrencyPipe, NgFor, NgIf } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonSpinner } from '@ionic/angular/standalone';

import {
  CERTIFICATION_STATUS_LABELS,
  VERIFICATION_STATUS_LABELS,
} from '../../../core/constants/catalog.constants';
import { GuideProfileStore } from '../../../core/facades/guide-profile.store';
import { GuideCertification, GuideProfile } from '../../../core/models/domain.models';
import { GuideCertificationsApiService } from '../../../core/services/guide-certifications-api.service';
import { OnboardingStepsComponent } from '../../../shared/components/onboarding-steps/onboarding-steps.component';

@Component({
  selector: 'app-review',
  templateUrl: './review.page.html',
  styleUrls: ['./review.page.scss'],
  imports: [CurrencyPipe, IonButton, IonContent, IonIcon, IonSpinner, NgFor, NgIf, OnboardingStepsComponent],
})
export class ReviewPage {
  readonly verificationLabels = VERIFICATION_STATUS_LABELS;
  readonly certificationLabels = CERTIFICATION_STATUS_LABELS;

  profile: GuideProfile | null = null;
  documents: GuideCertification[] = [];
  loading = false;
  errorMessage = '';

  private readonly profileStore = inject(GuideProfileStore);
  private readonly certificationsApi = inject(GuideCertificationsApiService);
  private readonly router = inject(Router);

  ionViewWillEnter(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = '';

    this.profileStore.load().subscribe({
      next: (profile) => {
        this.profile = profile;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'No pudimos cargar tu perfil. Intenta de nuevo.';
      },
    });

    this.certificationsApi.listMyCertifications().subscribe({
      next: (documents) => (this.documents = documents),
      error: () => undefined,
    });
  }

  finish(): void {
    void this.router.navigate(['/home'], { replaceUrl: true });
  }
}
