import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  RaahChangeEmailRequest,
  RaahChangeJourneyRoleRequest,
  RaahChangeVehicleRequest,
  RaahDeactivateAccountResponse,
  RaahEmailChangeRequested,
  RaahMyProfile,
  RaahPhotoRemovalResult,
  RaahPhotoUploadResult,
  RaahProfileOptions,
  RaahPublicProfile,
  RaahRoleChangePreflight,
  RaahRoleChangeResult,
  RaahUpdateMyProfileRequest,
  RaahVerifyEmailChangeRequest,
  RaahVerifyEmailChangeResponse,
} from '@org/shared-models';
import { API_BASE_URL } from './api-base-url.token';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class RaahProfileService {
  private readonly api = inject(ApiService);
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);

  getMyProfile(): Observable<RaahMyProfile> {
    return this.api.get<RaahMyProfile>('/me/profile');
  }

  getPreview(): Observable<RaahPublicProfile> {
    return this.api.get<RaahPublicProfile>('/me/profile/preview');
  }

  getOptions(): Observable<RaahProfileOptions> {
    return this.api.get<RaahProfileOptions>('/me/profile/options');
  }

  updateMyProfile(payload: RaahUpdateMyProfileRequest): Observable<RaahMyProfile> {
    return this.api.put<RaahMyProfile>('/me/profile', payload);
  }

  uploadPhoto(file: File): Observable<RaahPhotoUploadResult> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<RaahPhotoUploadResult>(`${this.baseUrl}/me/profile/photo`, formData);
  }

  removePhoto(): Observable<RaahPhotoRemovalResult> {
    return this.api.delete<RaahPhotoRemovalResult>('/me/profile/photo');
  }

  changeVehicle(vehicleType: string): Observable<RaahMyProfile> {
    const payload: RaahChangeVehicleRequest = { vehicleType };
    return this.api.put<RaahMyProfile>('/me/profile/vehicle', payload);
  }

  requestEmailChange(newEmail: string): Observable<RaahEmailChangeRequested> {
    const payload: RaahChangeEmailRequest = { newEmail };
    return this.api.post<RaahEmailChangeRequested>('/me/profile/email-change', payload);
  }

  verifyEmailChange(token: string): Observable<RaahVerifyEmailChangeResponse> {
    const payload: RaahVerifyEmailChangeRequest = { token };
    return this.api.post<RaahVerifyEmailChangeResponse>('/auth/email-change/verify', payload);
  }

  getRoleChangePreflight(): Observable<RaahRoleChangePreflight> {
    return this.api.get<RaahRoleChangePreflight>('/me/profile/role-change/preflight');
  }

  changeRole(payload: RaahChangeJourneyRoleRequest): Observable<RaahRoleChangeResult> {
    return this.api.post<RaahRoleChangeResult>('/me/profile/role-change', payload);
  }

  deactivateAccount(confirm: boolean): Observable<RaahDeactivateAccountResponse> {
    return this.api.post<RaahDeactivateAccountResponse>('/me/profile/deactivate', { confirm });
  }
}
