import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '@org/auth';
import { catchError, switchMap, throwError } from 'rxjs';

const RETRY_HEADER = 'x-auth-refresh-retry';
const AUTH_ENDPOINT_RE = /\/auth(\/validate|\/refresh|\/logout)?$/;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const token = authService.getAccessToken();
  const credentialRequest = req.clone({
    setHeaders: token ? { Authorization: `Bearer ${token}` } : {},
    withCredentials: true,
  });

  return next(credentialRequest).pipe(
    catchError((error: HttpErrorResponse) => {
      if (shouldExpireSilently(error, credentialRequest, authService)) {
        authService.expireSessionSilently();
        return throwError(() => error);
      }

      if (!shouldRefresh(error, credentialRequest, authService)) {
        return throwError(() => error);
      }

      return authService.refreshSession().pipe(
        switchMap(() => {
          const retryToken = authService.getAccessToken();
          const retried = credentialRequest.clone({
            setHeaders: {
              [RETRY_HEADER]: '1',
              ...(retryToken ? { Authorization: `Bearer ${retryToken}` } : {}),
            },
            withCredentials: true,
          });
          return next(retried);
        }),
        catchError((refreshError) => {
          authService.setUnauthenticated();
          router.navigate(['/login'], {
            queryParams: { returnUrl: router.url },
          });
          return throwError(() => refreshError);
        }),
      );
    }),
  );
};

function shouldRefresh(
  error: HttpErrorResponse,
  request: { headers: { has: (name: string) => boolean }; url: string },
  authService: AuthService,
): boolean {
  if (error.status !== 401) return false;
  if (request.headers.has(RETRY_HEADER)) return false;
  if (!authService.shouldAutoRefresh()) return false;
  return !AUTH_ENDPOINT_RE.test(request.url);
}

function shouldExpireSilently(
  error: HttpErrorResponse,
  request: { headers: { has: (name: string) => boolean }; url: string },
  authService: AuthService,
): boolean {
  if (error.status !== 401) return false;
  if (request.headers.has(RETRY_HEADER)) return false;
  if (AUTH_ENDPOINT_RE.test(request.url)) return false;
  return !authService.shouldAutoRefresh();
}
