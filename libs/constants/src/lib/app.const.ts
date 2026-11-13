export const APP_NAME = 'Raah';
export const DEFAULT_PAGE_SIZE = 10;

/**
 * Root URLs of each deployed app, relative to the shared origin.
 * These match the base-href each app is built with (single-port dev
 * server and IIS sub-application deployment both mount apps here).
 * Override at the call site if an app is hosted on a separate origin.
 */
export const APP_URLS = {
  PUBLIC: '/',
  ADMIN: '/admin',
  MEMBER: '/member',
} as const;
