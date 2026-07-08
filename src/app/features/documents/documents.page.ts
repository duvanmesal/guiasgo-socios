import { NgIf } from '@angular/common';
import { Component, inject, ViewChild } from '@angular/core';
import {
  IonContent,
  IonFooter,
  IonHeader,
  IonTitle,
  IonToolbar,
} from '@ionic/angular/standalone';

import { GuideProfileStore } from '../../core/facades/guide-profile.store';
import { AppTabBarComponent } from '../../shared/components/app-tab-bar/app-tab-bar.component';
import { CertificationManagerComponent } from '../../shared/components/certification-manager/certification-manager.component';

@Component({
  selector: 'app-documents',
  templateUrl: './documents.page.html',
  styleUrls: ['./documents.page.scss'],
  imports: [
    AppTabBarComponent,
    CertificationManagerComponent,
    IonContent,
    IonFooter,
    IonHeader,
    IonTitle,
    IonToolbar,
    NgIf,
  ],
})
export class DocumentsPage {
  @ViewChild(CertificationManagerComponent) certManager?: CertificationManagerComponent;

  readonly store = inject(GuideProfileStore);

  ionViewWillEnter(): void {
    this.certManager?.load();

    // Mantiene fresco el estado de verificacion que se muestra arriba.
    this.store.load().subscribe({ error: () => undefined });
  }
}
