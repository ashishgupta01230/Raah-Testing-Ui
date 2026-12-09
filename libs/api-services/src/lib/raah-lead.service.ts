import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  RaahConnectPreflight,
  RaahConnectResult,
  RaahDismissResult,
  RaahGenderFilter,
  RaahLeadDetail,
  RaahLeadHistoryItem,
  RaahLeadListQuery,
  RaahLeadListResponse,
  RaahLegFilter,
  RaahUndoDismissResult,
} from '@org/shared-models';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class RaahLeadService {
  private readonly api = inject(ApiService);

  getLeads(query: RaahLeadListQuery = {}): Observable<RaahLeadListResponse> {
    return this.api.get<RaahLeadListResponse>('/leads', {
      leg: this.legParam(query.leg),
      gender: this.genderParam(query.gender),
      limit: query.limit,
      cursor: query.cursor,
    });
  }

  getDismissed(cursor: string | null = null, limit = 20): Observable<RaahLeadListResponse> {
    return this.api.get<RaahLeadListResponse>('/leads/dismissed', {
      cursor: cursor ?? undefined,
      limit,
    });
  }

  getLead(leadId: number): Observable<RaahLeadDetail> {
    return this.api.get<RaahLeadDetail>(`/leads/${leadId}`);
  }

  dismiss(leadId: number): Observable<RaahDismissResult> {
    return this.api.post<RaahDismissResult>(`/leads/${leadId}/dismiss`, {});
  }

  undoDismiss(leadId: number): Observable<RaahUndoDismissResult> {
    return this.api.post<RaahUndoDismissResult>(`/leads/${leadId}/undo-dismiss`, {});
  }

  getConnectPreflight(leadId: number): Observable<RaahConnectPreflight> {
    return this.api.get<RaahConnectPreflight>(`/leads/${leadId}/connect-preflight`);
  }

  connect(leadId: number): Observable<RaahConnectResult> {
    return this.api.post<RaahConnectResult>(`/leads/${leadId}/connect`, {});
  }

  getHistory(leadId: number): Observable<RaahLeadHistoryItem[]> {
    return this.api.get<RaahLeadHistoryItem[]>(`/leads/${leadId}/history`);
  }

  private legParam(leg: RaahLegFilter | undefined): string | undefined {
    return leg && leg !== 'any' ? leg : undefined;
  }

  private genderParam(gender: RaahGenderFilter | undefined): string | undefined {
    return gender && gender !== 'any' ? gender : undefined;
  }
}
