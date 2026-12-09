import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  RaahActivationResult,
  RaahCity,
  RaahCityRequestRequest,
  RaahCityRequestResult,
  RaahDeactivationResult,
  RaahDeactivateRouteRequest,
  RaahReviewResult,
  RaahReviewRouteRequest,
  RaahRoute,
  RaahRouteHistory,
  RaahRouteOptions,
  RaahSaveRouteRequest,
  RaahValidatePointsRequest,
  RaahValidatePointsResult,
} from '@org/shared-models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class RaahRouteService {
  private readonly api = inject(ApiService);

  getCurrent(): Observable<RaahRoute | null> {
    return this.api.get<RaahRoute | null>('/me/route');
  }

  getById(routeId: number): Observable<RaahRoute> {
    return this.api.get<RaahRoute>(`/me/route/${routeId}`);
  }

  getOptions(): Observable<RaahRouteOptions> {
    return this.api.get<RaahRouteOptions>('/me/route/options');
  }

  getCities(search = ''): Observable<RaahCity[]> {
    return this.api.get<RaahCity[]>('/me/route/cities', { search });
  }

  createDraft(): Observable<RaahRoute> {
    return this.api.post<RaahRoute>('/me/route', {});
  }

  save(routeId: number, payload: RaahSaveRouteRequest): Observable<RaahRoute> {
    return this.api.put<RaahRoute>(`/me/route/${routeId}`, payload);
  }

  validatePoints(
    routeId: number,
    payload: RaahValidatePointsRequest,
  ): Observable<RaahValidatePointsResult> {
    return this.api.post<RaahValidatePointsResult>(
      `/me/route/${routeId}/points/validate`,
      payload,
    );
  }

  review(routeId: number, payload: RaahReviewRouteRequest | null): Observable<RaahReviewResult> {
    return this.api.post<RaahReviewResult>(`/me/route/${routeId}/review`, payload ?? {});
  }

  activate(routeId: number): Observable<RaahActivationResult> {
    return this.api.post<RaahActivationResult>(`/me/route/${routeId}/activate`, {});
  }

  deactivate(routeId: number, confirm = true): Observable<RaahDeactivationResult> {
    const payload: RaahDeactivateRouteRequest = { confirm };
    return this.api.post<RaahDeactivationResult>(`/me/route/${routeId}/deactivate`, payload);
  }

  requestCity(routeId: number, cityName: string): Observable<RaahCityRequestResult> {
    const payload: RaahCityRequestRequest = { cityName };
    return this.api.post<RaahCityRequestResult>(
      `/me/route/${routeId}/city-requests`,
      payload,
    );
  }

  getHistory(cursor: string | null = null, take = 20): Observable<RaahRouteHistory> {
    return this.api.get<RaahRouteHistory>('/me/route/history', {
      cursor: cursor ?? undefined,
      take,
    });
  }
}
