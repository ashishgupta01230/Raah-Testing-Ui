export interface AuthCookieConfig {
  accessToken: string;
  refreshToken: string;
  legacyRefreshToken: string;
}

export interface AppEnvironment {
  production: boolean;
  apiUrl: string;
  authCookies: AuthCookieConfig;
}

/**
 * Single source of truth for per-mode API config, shared by all three apps.
 * Each app's src/environments/environment.ts (and .production.ts/.staging.ts)
 * just re-exports one of these — change the value HERE once and every app
 * picks it up, instead of editing the same apiUrl in three places.
 *
 * If an app ever needs a genuinely different apiUrl than the others, give
 * that app's own environment file a literal object instead of re-exporting
 * from here — these three are shared defaults, not a hard requirement.
 */
// The API prefixes every controller route with "api" (see Binsera.API's
// RoutePrefixConvention), so every environment's apiUrl must include it.
export const DEV_ENVIRONMENT: AppEnvironment = {
  production: false,
  apiUrl: 'https://localhost:7050/api',
  authCookies: {
    accessToken: 'AB_dev_accessToken',
    refreshToken: 'AB_dev_refreshToken',
    legacyRefreshToken: 'AB_dev_binsera_refresh_token',
  },
};

export const STAGING_ENVIRONMENT: AppEnvironment = {
  production: false,
  apiUrl: 'https://api.Raah.in/api',
  authCookies: {
    accessToken: 'AB_qa_accessToken',
    refreshToken: 'AB_qa_refreshToken',
    legacyRefreshToken: 'AB_qa_binsera_refresh_token',
  },
};

export const PRODUCTION_ENVIRONMENT: AppEnvironment = {
  production: true,
  // Relative: in production the API serves these Angular apps from its own
  // wwwroot, so calls stay same-origin under the API's "/api" prefix
  // instead of pointing at a separate domain.
  apiUrl: '/api',
  authCookies: {
    accessToken: 'AB_prod_accessToken',
    refreshToken: 'AB_prod_refreshToken',
    legacyRefreshToken: 'AB_prod_binsera_refresh_token',
  },
};
