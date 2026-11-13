import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';

export interface IndustryDto {
  id: number;
  name: string;
  sortOrder: number;
}

export interface FunctionalAreaDto {
  id: number;
  industryId: number;
  name: string;
  sortOrder: number;
}

export interface CurrentRoleDto {
  id: number;
  functionalAreaId: number;
  name: string;
  sortOrder: number;
}

export interface SpecializationDto {
  id: number;
  currentRoleId: number;
  name: string;
  sortOrder: number;
}

export interface JobCategoryPayload {
  industryId: number | null;
  functionalAreaId: number | null;
  currentRoleId: number | null;
  specializationId: number | null;
}

export interface JobCategorySelection extends JobCategoryPayload {
  id: number;
  regNo: number;
}

@Injectable({ providedIn: 'root' })
export class JobCategoryService {
  private readonly api = inject(ApiService);

  getIndustries(): Observable<IndustryDto[]> {
    return this.api.get<IndustryDto[]>('/job-category/industries');
  }

  getFunctionalAreas(industryId: number): Observable<FunctionalAreaDto[]> {
    return this.api.get<FunctionalAreaDto[]>('/job-category/functional-areas', { industryId });
  }

  getCurrentRoles(functionalAreaId: number): Observable<CurrentRoleDto[]> {
    return this.api.get<CurrentRoleDto[]>('/job-category/current-roles', { functionalAreaId });
  }

  getSpecializations(currentRoleId: number): Observable<SpecializationDto[]> {
    return this.api.get<SpecializationDto[]>('/job-category/specializations', { currentRoleId });
  }

  getMySelection(): Observable<JobCategorySelection | null> {
    return this.api.get<JobCategorySelection | null>('/job-category');
  }

  saveSelection(payload: JobCategoryPayload): Observable<JobCategorySelection> {
    return this.api.put<JobCategorySelection>('/job-category', payload);
  }
}