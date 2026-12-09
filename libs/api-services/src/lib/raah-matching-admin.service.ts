import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  RaahConfigScreen,
  RaahMatchingHealth,
  RaahMatchingRun,
  RaahRecalculateResult,
  RaahSaveConfigRequest,
  RaahSaveConfigResult,
  RaahTestMatchRequest,
  RaahTestMatchResult,
  RaahUnmatchedStop,
} from '@org/shared-models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class RaahMatchingAdminService {
  private readonly api = inject(ApiService);

  getHealth(city?: string, period?: string): Observable<RaahMatchingHealth> {
    return this.api.get<RaahMatchingHealth>('/admin/matching-health', {
      city: city && city !== 'all' ? city : undefined,
      period: period || undefined,
    });
  }

  getUnmatchedStops(): Observable<RaahUnmatchedStop[]> {
    return this.api.get<RaahUnmatchedStop[]>('/admin/matching-health/unmatched-stops');
  }

  recalculate(): Observable<RaahRecalculateResult> {
    return this.api.post<RaahRecalculateResult>('/admin/matching/recalculate', {});
  }

  getRun(runId: number): Observable<RaahMatchingRun> {
    return this.api.get<RaahMatchingRun>(`/admin/matching/runs/${runId}`);
  }

  testMatch(request: RaahTestMatchRequest): Observable<RaahTestMatchResult> {
    return this.api.post<RaahTestMatchResult>('/admin/config/test-match', request);
  }

  getConfig(): Observable<RaahConfigScreen> {
    return this.api.get<RaahConfigScreen>('/admin/config');
  }

  saveConfig(request: RaahSaveConfigRequest): Observable<RaahSaveConfigResult> {
    return this.api.put<RaahSaveConfigResult>('/admin/config', request);
  }
}
