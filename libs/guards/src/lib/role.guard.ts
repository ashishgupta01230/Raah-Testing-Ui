import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@org/auth';
import { APP_URLS } from '@org/constants';
import { Role } from '@org/shared-models';
import { DEV_LOGIN_URL, LOGIN_ROUTE, UNAUTHORIZED_ROUTE } from './route-tokens';

function isDevMode(): boolean {
  return !window.location.pathname.startsWith(APP_URLS.ADMIN) &&
         !window.location.pathname.startsWith(APP_URLS.MEMBER) &&
         window.location.port !== '' &&
         window.location.port !== '80' &&
         window.location.port !== '443';
}

export function roleGuard(allowedRoles: Role[]): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const unauthorizedRoute = inject(UNAUTHORIZED_ROUTE);

    if (!authService.isAuthenticated()) {
      const returnUrl = encodeURIComponent(window.location.href);

      if (isDevMode()) {
        const devLoginUrl = inject(DEV_LOGIN_URL);
        window.location.href = `${devLoginUrl}?returnUrl=${returnUrl}`;
      } else {
        const loginRoute = inject(LOGIN_ROUTE);
        window.location.href = `${loginRoute}?returnUrl=${returnUrl}`;
      }

      return false;
    }

    const hasAllowedRole = allowedRoles.some((role) => authService.hasRole(role));

    if (hasAllowedRole) {
      return true;
    }

    return router.parseUrl(unauthorizedRoute);
  };
}
