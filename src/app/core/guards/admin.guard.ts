import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SessionService } from '../services/session.service';

/** Panel de revision: solo cuentas admin/support. */
export const adminGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);

  if (!session.signedIn()) {
    return router.createUrlTree(['/auth/login']);
  }

  if (session.isStaff()) {
    return true;
  }

  // Una cuenta de guia que intenta entrar al panel vuelve a su inicio.
  if (session.isGuide()) {
    return router.createUrlTree(['/home']);
  }

  session.clear();
  return router.createUrlTree(['/auth/login']);
};
