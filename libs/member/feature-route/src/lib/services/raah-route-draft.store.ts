import { Injectable, signal } from '@angular/core';

export interface RaahRouteFormLeg {
  points: string[];
  days: string[];
  departureTime: string;
}

export interface RaahRouteFormState {
  routeId: number;
  startCityId: number | null;
  endCityId: number | null;
  going: RaahRouteFormLeg;
  returnLeg: RaahRouteFormLeg | null;
}

@Injectable({ providedIn: 'root' })
export class RaahRouteDraftStore {
  private readonly _state = signal<RaahRouteFormState | null>(null);
  readonly state = this._state.asReadonly();

  set(state: RaahRouteFormState): void {
    this._state.set(state);
  }

  clear(): void {
    this._state.set(null);
  }
}
