import { computed, inject, Injectable, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, catchError, finalize, map, Observable, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { API_BASE_URL } from '@org/api-services';
import { AUTH_COOKIE_CONFIG } from './auth-cookie.config';
import { AuthSessionPreferencesService } from './auth-session-preferences.service';
import { AuthSessionExpiryService } from './auth-session-expiry.service';
import { AuthRequest, AuthResponse, Role, User } from '@org/shared-models';
import { RoleId, isValidRole, VerifyResetTokenResponse } from '@org/shared-models';

interface AuthState {
  isAuthenticated: boolean;
  userId: string | null;
  roleId: RoleId | null;
  roleName: string | null;
  expiresIn: number;
  status: 'idle' | 'loading' | 'authenticated' | 'error' | 'unauthenticated';
  errorMessage: string | null;
}

interface AuthTokenResponse {
  accessToken?: string;
}

const INITIAL_AUTH_STATE: AuthState = {
  isAuthenticated: false,
  userId: null,
  roleId: null,
  roleName: null,
  expiresIn: 0,
  status: 'idle',
  errorMessage: null,
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly cookieConfig = inject(AUTH_COOKIE_CONFIG);
  private readonly sessionPreferences = inject(AuthSessionPreferencesService);
  private readonly sessionExpiry = inject(AuthSessionExpiryService);
  private readonly document = inject(DOCUMENT);

  private readonly state = signal<AuthState>(INITIAL_AUTH_STATE);
  private readonly authStateSubject = new BehaviorSubject<AuthState>(INITIAL_AUTH_STATE);
  private refreshInFlight$: Observable<void> | null = null;

  readonly authState = computed(() => this.state());
  readonly isAuthenticated = computed(() => this.state().isAuthenticated);
  readonly roleId = computed(() => this.state().roleId);
  readonly roleName = computed(() => this.state().roleName);
  readonly userId = computed(() => this.state().userId);
  readonly currentUser = signal<User | null>(null);

  readonly authState$ = this.authStateSubject.asObservable();

  readonly roles = computed<Role[]>(() => {
    const rid = this.state().roleId;
    if (!rid) return [];
    switch (rid) {
      case RoleId.SYSTEM_ADMIN:
      case RoleId.ADMIN:
        return ['admin'];
      case RoleId.MEMBER:
      case RoleId.MANAGER:
        return ['member'];
      default:
        return [];
    }
  });

  initializeSession(): Observable<void> {
    if (!this.sessionPreferences.hasSessionHint()) {
      return of(void 0);
    }

    this.patch({ status: 'loading', errorMessage: null });

    return this.http
      .get<AuthResponse>(`${this.baseUrl}/auth/validate`, { withCredentials: true })
      .pipe(
        tap((response) => this.setAuthenticatedState(response)),
        map(() => void 0),
        catchError((error) => {
          this.handleValidationError(error);
          return of(void 0);
        }),
      );
  }

  login(payload: AuthRequest): Observable<AuthResponse> {
    this.patch({ status: 'loading', errorMessage: null });

    return this.http
      .post<AuthResponse>(`${this.baseUrl}/auth`, payload, { withCredentials: true })
      .pipe(
        tap((token) => this.persistAccessToken((token as AuthTokenResponse).accessToken)),
        tap(() => this.sessionPreferences.setPersistentSession(payload.keepMeSignedIn)),
        switchMap(() =>
          this.http.get<AuthResponse>(`${this.baseUrl}/auth/validate`, { withCredentials: true }),
        ),
        tap((response) => this.setAuthenticatedState(response)),
        catchError((error) => {
          this.applyErrorState(error);
          return throwError(() => error);
        }),
      );
  }

  /**
   * Establishes the auth state after a member registration response that already set the
   * access/refresh cookies server-side (see MembersService.registerMember) — mirrors login()'s
   * tail end, without a password round-trip.
   */
  establishSessionFromRegistration(accessToken: string | undefined): Observable<void> {
    this.patch({ status: 'loading', errorMessage: null });
    this.persistAccessToken(accessToken);
    this.sessionPreferences.setPersistentSession(false);

    return this.http
      .get<AuthResponse>(`${this.baseUrl}/auth/validate`, { withCredentials: true })
      .pipe(
        tap((response) => this.setAuthenticatedState(response)),
        map(() => void 0),
        catchError((error) => {
          this.applyErrorState(error);
          return throwError(() => error);
        }),
      );
  }

  refreshSession(): Observable<void> {
    if (!this.shouldAutoRefresh()) {
      return throwError(() => new HttpErrorResponse({ status: 401, statusText: 'Session expired' }));
    }

    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    this.refreshInFlight$ = this.http
      .post<AuthResponse>(`${this.baseUrl}/auth/refresh`, {}, { withCredentials: true })
      .pipe(
        tap((token) => this.persistAccessToken((token as AuthTokenResponse).accessToken)),
        switchMap(() =>
          this.http.get<AuthResponse>(`${this.baseUrl}/auth/validate`, { withCredentials: true }),
        ),
        tap((response) => this.setAuthenticatedState(response)),
        map(() => void 0),
        catchError((error) => {
          this.setUnauthenticated();
          return throwError(() => error);
        }),
        finalize(() => {
          this.refreshInFlight$ = null;
        }),
        shareReplay(1),
      );

    return this.refreshInFlight$;
  }

  logout(): Observable<void> {
    return this.http
      .post<void>(`${this.baseUrl}/auth/logout`, {}, { withCredentials: true })
      .pipe(
        tap(() => {
          this.sessionPreferences.clearPersistentSession();
          this.clearAllCookiesAndStorage();
          this.setUnauthenticated();
          this.redirectToLogin();
        }),
        catchError(() => {
          this.sessionPreferences.clearPersistentSession();
          this.clearAllCookiesAndStorage();
          this.setUnauthenticated();
          this.redirectToLogin();
          return of(void 0);
        }),
      );
  }

  setUnauthenticated(message: string | null = null): void {
    this.sessionExpiry.cancelAutoLogout();
    this.sessionPreferences.clearSessionHint();
    this.clearAccessToken();
    this.setState({
      ...INITIAL_AUTH_STATE,
      status: 'unauthenticated',
      errorMessage: message,
    });
  }

  shouldAutoRefresh(): boolean {
    return this.sessionPreferences.isPersistentSession();
  }

  getAccessToken(): string | null {
    try {
      return localStorage.getItem(this.tokenStorageKey);
    } catch {
      return null;
    }
  }

  expireSessionSilently(): void {
    this.setUnauthenticated();
    this.redirectToLogin();
  }

  forgotPassword(payload: { userName: string }): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/api/auth/reset-password`, payload, {
      withCredentials: true,
    });
  }

  verifyResetToken(token: string): Observable<VerifyResetTokenResponse> {
    return this.http.get<VerifyResetTokenResponse>(
      `${this.baseUrl}/api/auth/reset-password/verify`,
      { params: { token }, withCredentials: true },
    );
  }

  resetPassword(payload: {
    token: string;
    newPassword: string;
    confirmPassword: string;
  }): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/api/auth/reset-password/change`, payload, {
      withCredentials: true,
    });
  }

  hasRole(role: Role): boolean {
    return this.roles().includes(role);
  }

  private redirectToLogin(): void {
    const loginUrl = `${window.location.protocol}//${window.location.host}/login?loggedOut=1`;
    this.document.defaultView?.location.replace(loginUrl);
  }

  private clearAllCookiesAndStorage(): void {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('binsera.auth.')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => localStorage.removeItem(key));
    } catch {
      // ignore
    }
    this.clearAccessToken();
  }

  private get tokenStorageKey(): string {
    return `binsera.auth.token.${this.cookieConfig.accessToken}`;
  }

  private persistAccessToken(token: string | undefined): void {
    if (!token) return;
    try {
      localStorage.setItem(this.tokenStorageKey, token);
    } catch {
      // ignore
    }
  }

  private clearAccessToken(): void {
    try {
      localStorage.removeItem(this.tokenStorageKey);
    } catch {
      // ignore
    }
  }

  private patch(partial: Partial<AuthState>): void {
    this.setState({ ...this.state(), ...partial });
  }

  private setState(nextState: AuthState): void {
    this.state.set(nextState);
    this.authStateSubject.next(nextState);
  }

  private setAuthenticatedState(response: AuthResponse): void {
    if (!isValidRole(response.roleId)) {
      this.sessionPreferences.clearSessionHint();
      this.setState({
        ...INITIAL_AUTH_STATE,
        status: 'error',
        errorMessage: 'Unable to access system at this time',
      });
      return;
    }

    this.sessionPreferences.setSessionHint();
    this.sessionExpiry.scheduleAutoLogout(
      response.expiresIn,
      this.shouldAutoRefresh(),
      () => this.expireSessionSilently(),
    );
    this.setState({
      isAuthenticated: true,
      userId: response.userId,
      roleId: response.roleId,
      roleName: RoleId[response.roleId],
      expiresIn: response.expiresIn,
      status: 'authenticated',
      errorMessage: null,
    });
    this.currentUser.set({
      id: response.userId,
      email: '',
      firstName: RoleId[response.roleId],
      lastName: '',
      roles: this.roles(),
      createdAt: new Date().toISOString(),
    });
  }

  private handleValidationError(error: unknown): void {
    const status = error instanceof HttpErrorResponse ? error.status : 0;

    if (status === 401) {
      this.setUnauthenticated();
      return;
    }

    this.setState({
      ...INITIAL_AUTH_STATE,
      status: 'error',
      errorMessage: 'Unable to access system at this time',
    });
  }

  private applyErrorState(error: unknown): void {
    const status = error instanceof HttpErrorResponse ? error.status : 0;

    let errorMessage = 'Unable to complete authentication request.';
    if (status === 401) errorMessage = 'Invalid email or password.';
    else if (status === 403) errorMessage = 'Your account is disabled. Please contact support.';
    else if (status >= 500) errorMessage = 'System unavailable. Please try again later.';
    else if (status === 400) errorMessage = 'Please check your email and password';

    this.setState({
      ...INITIAL_AUTH_STATE,
      status: status === 401 ? 'unauthenticated' : 'error',
      errorMessage,
    });
  }
}
