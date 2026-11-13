import { InjectionToken } from '@angular/core';
import { AuthCookieConfig } from '@org/constants';

export const AUTH_COOKIE_CONFIG = new InjectionToken<AuthCookieConfig>('AUTH_COOKIE_CONFIG', {
  factory: () => ({
    accessToken: 'HITI_dev_accessToken',
    refreshToken: 'HITI_dev_refreshToken',
    legacyRefreshToken: 'HITI_dev_binsera_refresh_token',
  }),
});
