import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionService } from '../services/session.service';

/**
 * La app de socios es solo para cuentas con rol de guia. Una cuenta que
 * inicio sesion pero no tiene el rol (ej. un turista) vuelve al login con
 * la sesion cerrada para evitar llamadas que la API rechazaria.
 */
export const guideGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);

  if (!session.signedIn()) {
    return router.createUrlTree(['/auth/login']);
  }

  if (session.isGuide()) {
    return true;
  }

  // El personal de operaciones tiene su propio panel en esta app.
  if (session.isStaff()) {
    return router.createUrlTree(['/admin']);
  }

  session.clear();
  return router.createUrlTree(['/auth/login']);
};
