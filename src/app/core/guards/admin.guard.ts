import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const user = auth.currentUser() as Record<string, unknown> | null;
  const role = String(user?.['role'] ?? '').trim().toLowerCase();

  if (role === 'admin') {
    return true;
  }

  return router.createUrlTree(['/dashboard']);
};