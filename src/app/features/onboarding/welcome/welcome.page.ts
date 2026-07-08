import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonIcon } from '@ionic/angular/standalone';

import { SessionService } from '../../../core/services/session.service';

@Component({
  selector: 'app-welcome',
  templateUrl: './welcome.page.html',
  styleUrls: ['./welcome.page.scss'],
  imports: [IonButton, IonContent, IonIcon],
})
export class WelcomePage {
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  ionViewWillEnter(): void {
    // Con sesion activa no tiene sentido ver la bienvenida: directo al inicio.
    if (this.session.signedIn()) {
      void this.router.navigate(['/home'], { replaceUrl: true });
    }
  }

  goLogin(): void {
    void this.router.navigate(['/auth/login']);
  }

  goRegister(): void {
    void this.router.navigate(['/auth/register']);
  }
}
