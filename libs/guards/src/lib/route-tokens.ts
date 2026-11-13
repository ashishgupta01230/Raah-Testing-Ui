import { InjectionToken } from '@angular/core';

/**
 * Login lives on the public-site app. Admin/member redirect unauthenticated
 * users here via hard browser navigation (login is a different Angular
 * bundle). Default '/login' points to the public-site's login page,
 * which works for single-port mode (all apps on same origin) and
 * IIS deployment (base-href handles the '/admin' or '/franchise' prefix).
 */
export const LOGIN_ROUTE = new InjectionToken<string>('LOGIN_ROUTE', {
  factory: () => '/login',
});

export const UNAUTHORIZED_ROUTE = new InjectionToken<string>('UNAUTHORIZED_ROUTE', {
  factory: () => '/unauthorized',
});

export const DEFAULT_AUTHENTICATED_ROUTE = new InjectionToken<string>(
  'DEFAULT_AUTHENTICATED_ROUTE',
  { factory: () => '/' }
);

/**
 * Full URL for the public-site login page in dev mode (when running
 * nx serve on a different port). E.g. 'http://localhost:4200/login'.
 * Guards append ?returnUrl=<current-url> so the login page can
 * redirect back after authentication.
 */
export const DEV_LOGIN_URL = new InjectionToken<string>('DEV_LOGIN_URL', {
  factory: () => 'http://localhost:4200/login',
});
