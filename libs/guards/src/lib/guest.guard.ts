import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@org/auth';
import { DEFAULT_AUTHENTICATED_ROUTE } from './route-tokens';

export const guestGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const defaultAuthenticatedRoute = inject(DEFAULT_AUTHENTICATED_ROUTE);

  if (authService.isAuthenticated()) {
    return router.parseUrl(defaultAuthenticatedRoute);
  }

  return true;
};
