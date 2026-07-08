import { NgIf } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonSpinner,
  IonText,
} from '@ionic/angular/standalone';

import { AuthFacade } from '../../../core/facades/auth.facade';
import { GuideProfileStore } from '../../../core/facades/guide-profile.store';
import { SessionService } from '../../../core/services/session.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [FormsModule, IonButton, IonContent, IonIcon, IonInput, IonItem, IonLabel, IonSpinner, IonText, NgIf, RouterLink],
})
export class LoginPage {
  email = '';
  password = '';
  loading = false;
  errorMessage = '';

  private readonly auth = inject(AuthFacade);
  private readonly session = inject(SessionService);
  private readonly profileStore = inject(GuideProfileStore);
  private readonly router = inject(Router);

  submit(): void {
    if (this.loading) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        // El personal de operaciones entra directo al panel de revision.
        if (this.session.isStaff()) {
          this.loading = false;
          void this.router.navigate(['/admin'], { replaceUrl: true });
          return;
        }

        if (!this.session.isGuide()) {
          this.session.clear();
          this.loading = false;
          this.errorMessage =
            'Esta cuenta no es de guia. Usa la app de turistas o crea una cuenta de socio.';
          return;
        }

        this.routeBySetupState();
      },
      error: () => {
        this.loading = false;
        this.errorMessage = 'No pudimos iniciar sesion. Revisa tus credenciales.';
      },
    });
  }

  /**
   * Un guia que aun no creo su perfil profesional retoma el flujo inicial;
   * el resto va directo al inicio.
   */
  private routeBySetupState(): void {
    this.profileStore.load().subscribe({
      next: () => {
        this.loading = false;
        void this.router.navigate(['/home'], { replaceUrl: true });
      },
      error: (error: unknown) => {
        this.loading = false;

        if (error instanceof HttpErrorResponse && error.status === 404) {
          void this.router.navigate(['/onboarding/profile'], { replaceUrl: true });
          return;
        }

        // Con un error transitorio dejamos pasar al inicio; alli se reintenta.
        void this.router.navigate(['/home'], { replaceUrl: true });
      },
    });
  }
}
