import { NgFor } from '@angular/common';
import { Component, Input } from '@angular/core';

/**
 * Indicador del flujo inicial del socio: Cuenta → Perfil → Documentos → Revision.
 * `current` es 1-based; los pasos anteriores se muestran completados.
 */
@Component({
  selector: 'app-onboarding-steps',
  templateUrl: './onboarding-steps.component.html',
  styleUrls: ['./onboarding-steps.component.scss'],
  imports: [NgFor],
})
export class OnboardingStepsComponent {
  @Input({ required: true }) current = 1;

  readonly steps = ['Cuenta', 'Perfil', 'Documentos', 'Revision'];
}
