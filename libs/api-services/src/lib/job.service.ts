import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService, QueryParams } from './api.service';
import {
  JobDetail,
  JobListItem,
  JobPagedResult,
  JobSearchParams,
  JobApplicationResponse,
  MyApplicationItem,
} from '@org/shared-models';

@Injectable({ providedIn: 'root' })
export class JobService {
  private readonly api = inject(ApiService);

  searchJobs(params: JobSearchParams): Observable<JobPagedResult<JobListItem>> {
    return this.api.get<JobPagedResult<JobListItem>>('/jobs', params as QueryParams);
  }

  getJob(id: number): Observable<JobDetail> {
    return this.api.get<JobDetail>(`/jobs/${id}`);
  }

  apply(id: number): Observable<JobApplicationResponse> {
    return this.api.post<JobApplicationResponse>(`/jobs/${id}/apply`, {});
  }

  getMyApplications(): Observable<MyApplicationItem[]> {
    return this.api.get<MyApplicationItem[]>('/jobs/my-applications');
  }
}