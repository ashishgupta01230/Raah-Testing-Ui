import { Injectable, OnDestroy, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class RaahConnectivityService implements OnDestroy {
  private readonly _isOnline = signal(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );

  readonly isOnline = this._isOnline.asReadonly();

  private readonly handleOnline = () => this._isOnline.set(true);
  private readonly handleOffline = () => this._isOnline.set(false);

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('offline', this.handleOffline);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline);
      window.removeEventListener('offline', this.handleOffline);
    }
  }
}
