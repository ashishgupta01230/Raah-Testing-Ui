import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideToastr } from 'ngx-toastr';
import { authInterceptor, loadingInterceptor, toastInterceptor } from '@org/interceptors';
import { AuthService, AUTH_COOKIE_CONFIG } from '@org/auth';
import { API_BASE_URL } from '@org/api-services';
import { ADMIN_ROUTES } from './app.routes';
import { environment } from '../environments/environment';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideBrowserGlobalErrorListeners(),
    provideRouter(ADMIN_ROUTES),
    provideHttpClient(withInterceptors([loadingInterceptor, authInterceptor, toastInterceptor])),
    provideAnimationsAsync(),
    provideToastr({ timeOut: 4000, positionClass: 'toast-top-right', preventDuplicates: true }),
    provideAppInitializer(() => inject(AuthService).initializeSession()),
    { provide: API_BASE_URL, useValue: environment.apiUrl },
    { provide: AUTH_COOKIE_CONFIG, useValue: environment.authCookies },
  ],
};
