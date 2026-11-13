import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService, QueryParams } from './api.service';
import {
  AdminJobListParams,
  ApplicationListParams,
  ApplicationStatusName,
  JobApplicationItem,
  JobApplicationResponse,
  JobDetail,
  JobListItem,
  JobPagedResult,
  JobRequest,
} from '@org/shared-models';

@Injectable({ providedIn: 'root' })
export class AdminJobService {
  private readonly api = inject(ApiService);

  getJobs(params: AdminJobListParams): Observable<JobPagedResult<JobListItem>> {
    return this.api.get<JobPagedResult<JobListItem>>('/admin/jobs', params as QueryParams);
  }

  getJob(id: number): Observable<JobDetail> {
    return this.api.get<JobDetail>(`/admin/jobs/${id}`);
  }

  createJob(body: JobRequest): Observable<JobDetail> {
    return this.api.post<JobDetail>('/admin/jobs', body);
  }

  updateJob(id: number, body: JobRequest): Observable<JobDetail> {
    return this.api.put<JobDetail>(`/admin/jobs/${id}`, body);
  }

  publishJob(id: number): Observable<JobDetail> {
    return this.api.post<JobDetail>(`/admin/jobs/${id}/publish`, {});
  }

  pauseJob(id: number): Observable<JobDetail> {
    return this.api.post<JobDetail>(`/admin/jobs/${id}/pause`, {});
  }

  closeJob(id: number): Observable<JobDetail> {
    return this.api.post<JobDetail>(`/admin/jobs/${id}/close`, {});
  }

  getApplications(params: ApplicationListParams): Observable<JobPagedResult<JobApplicationItem>> {
    return this.api.get<JobPagedResult<JobApplicationItem>>(
      '/admin/applications',
      params as QueryParams,
    );
  }

  updateApplicationStatus(id: number, status: ApplicationStatusName): Observable<JobApplicationResponse> {
    return this.api.put<JobApplicationResponse>(`/admin/applications/${id}/status`, { status });
  }
}