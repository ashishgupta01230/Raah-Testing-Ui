import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, forkJoin, shareReplay, tap, throwError } from 'rxjs';
import { RaahRouteService } from '@org/api-services';
import { RaahRoute, RaahRouteOptions } from '@org/shared-models';
import { raahErrorMessage } from '@org/member-feature-profile';

@Injectable({ providedIn: 'root' })
export class RaahRouteStore {
  private readonly api = inject(RaahRouteService);

  private readonly _route = signal<RaahRoute | null>(null);
  private readonly _options = signal<RaahRouteOptions | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);
  private inFlight$: Observable<{ route: RaahRoute | null; options: RaahRouteOptions }> | null =
    null;

  readonly route = this._route.asReadonly();
  readonly options = this._options.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();

  load(force = false): Observable<{ route: RaahRoute | null; options: RaahRouteOptions }> {
    if (!force && this.inFlight$) {
      return this.inFlight$;
    }

    this._loading.set(true);
    this._error.set(null);

    this.inFlight$ = forkJoin({
      route: this.api.getCurrent(),
      options: this.api.getOptions(),
    }).pipe(
      tap(({ route, options }) => {
        this._route.set(route);
        this._options.set(options);
      }),
      catchError((error: unknown) => {
        this._error.set(raahErrorMessage(error, 'Your route could not be loaded.'));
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

  setRoute(route: RaahRoute | null): void {
    this._route.set(route);
    this._error.set(null);
  }

  setOptions(options: RaahRouteOptions): void {
    this._options.set(options);
  }

  clear(): void {
    this._route.set(null);
    this._options.set(null);
    this._error.set(null);
  }
}
