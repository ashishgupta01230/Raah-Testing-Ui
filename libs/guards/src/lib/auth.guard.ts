import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthService } from '@org/auth';
import { APP_URLS } from '@org/constants';
import { DEV_LOGIN_URL, LOGIN_ROUTE } from './route-tokens';

/**
 * Whether we're running in dev mode (nx serve on separate port) or
 * production (single-port / IIS). Detected by checking if the current
 * origin matches the default public-site port.
 */
function isDevMode(): boolean {
  return !window.location.pathname.startsWith(APP_URLS.ADMIN) &&
         !window.location.pathname.startsWith(APP_URLS.MEMBER) &&
         window.location.port !== '' &&
         window.location.port !== '80' &&
         window.location.port !== '443';
}

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);

  if (authService.isAuthenticated()) {
    return true;
  }

  const returnUrl = encodeURIComponent(window.location.href);

  if (isDevMode()) {
    const devLoginUrl = inject(DEV_LOGIN_URL);
    window.location.href = `${devLoginUrl}?returnUrl=${returnUrl}`;
  } else {
    const loginRoute = inject(LOGIN_ROUTE);
    window.location.href = `${loginRoute}?returnUrl=${returnUrl}`;
  }

  return false;
};
