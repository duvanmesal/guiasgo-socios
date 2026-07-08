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
import { OnboardingStepsComponent } from '../../../shared/components/onboarding-steps/onboarding-steps.component';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  imports: [
    FormsModule,
    IonButton,
    IonContent,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonSpinner,
    IonText,
    NgIf,
    OnboardingStepsComponent,
    RouterLink,
  ],
})
export class RegisterPage {
  firstName = '';
  middleName = '';
  firstLastName = '';
  secondLastName = '';
  email = '';
  phoneCountryCode = '+57';
  phoneNumber = '';
  password = '';
  confirmPassword = '';

  loading = false;
  errorMessage = '';
  fieldErrors: Partial<
    Record<
      | 'firstName'
      | 'firstLastName'
      | 'secondLastName'
      | 'email'
      | 'phone'
      | 'password'
      | 'confirmPassword',
      string
    >
  > = {};

  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);

  submit(): void {
    if (this.loading || !this.validate()) {
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.auth
      .register({
        firstName: this.firstName.trim(),
        middleName: this.middleName.trim() || undefined,
        firstLastName: this.firstLastName.trim(),
        secondLastName: this.secondLastName.trim(),
        email: this.email.trim(),
        password: this.password,
        phoneCountryCode: this.phoneNumber.trim() ? this.phoneCountryCode.trim() : undefined,
        phoneNumber: this.phoneNumber.trim() || undefined,
        initialRole: 'guide',
      })
      .subscribe({
        next: () => {
          this.loading = false;
          void this.router.navigate(['/onboarding/profile'], { replaceUrl: true });
        },
        error: (error: unknown) => {
          this.loading = false;

          if (error instanceof HttpErrorResponse && error.status === 409) {
            this.errorMessage = 'Ya existe una cuenta con este correo. Intenta iniciar sesion.';
            return;
          }

          this.errorMessage = 'No pudimos crear tu cuenta. Intenta de nuevo en unos minutos.';
        },
      });
  }

  private validate(): boolean {
    this.fieldErrors = {};

    if (this.firstName.trim().length < 2) {
      this.fieldErrors.firstName = 'Escribe tu primer nombre.';
    }

    if (this.firstLastName.trim().length < 2) {
      this.fieldErrors.firstLastName = 'Escribe tu primer apellido.';
    }

    if (this.secondLastName.trim().length < 2) {
      this.fieldErrors.secondLastName = 'Escribe tu segundo apellido.';
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())) {
      this.fieldErrors.email = 'Escribe un correo valido.';
    }

    if (this.phoneNumber.trim()) {
      const digits = this.phoneNumber.trim().replace(/[^\d]/g, '');

      if (digits.length < 7 || digits.length > 15) {
        this.fieldErrors.phone = 'Escribe un numero valido (7 a 15 digitos) o deja el campo vacio.';
      } else if (!/^\+\d{1,4}$/.test(this.phoneCountryCode.trim())) {
        this.fieldErrors.phone = 'El prefijo debe tener el formato +57.';
      }
    }

    if (this.password.length < 8) {
      this.fieldErrors.password = 'La contrasena debe tener al menos 8 caracteres.';
    }

    if (this.confirmPassword !== this.password) {
      this.fieldErrors.confirmPassword = 'Las contrasenas no coinciden.';
    }

    return Object.keys(this.fieldErrors).length === 0;
  }
}
