import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, of, shareReplay, tap, throwError } from 'rxjs';
import { RaahProfileService } from '@org/api-services';
import { RaahMyProfile } from '@org/shared-models';
import { raahErrorMessage } from '../utils/raah-profile.utils';

@Injectable({ providedIn: 'root' })
export class RaahProfileStore {
  private readonly api = inject(RaahProfileService);

  private readonly _profile = signal<RaahMyProfile | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);
  private inFlight$: Observable<RaahMyProfile> | null = null;

  readonly profile = this._profile.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  load(force = false): Observable<RaahMyProfile> {
    const current = this._profile();
    if (!force && current) {
      return of(current);
    }
    if (!force && this.inFlight$) {
      return this.inFlight$;
    }

    this._loading.set(true);
    this._error.set(null);

    this.inFlight$ = this.api.getMyProfile().pipe(
      tap((profile) => this._profile.set(profile)),
      catchError((error: unknown) => {
        this._error.set(raahErrorMessage(error, 'Your profile could not be loaded.'));
        return throwError(() => error);
      }),
      finalize(() => {
        this._loading.set(false);
        this.inFlight$ = null;
      }),
      shareReplay(1),
    );

    return this.inFlight$;
  }

  setProfile(profile: RaahMyProfile): void {
    this._profile.set(profile);
    this._error.set(null);
  }

  patchProfile(partial: Partial<RaahMyProfile>): void {
    const current = this._profile();
    if (!current) return;
    this._profile.set({ ...current, ...partial });
  }

  clear(): void {
    this._profile.set(null);
    this._error.set(null);
  }
}
