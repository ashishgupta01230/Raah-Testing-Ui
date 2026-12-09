export interface RaahRatingSummary {
  average: number | null;
  count: number;
  isNewMember: boolean;
  threshold: number;
}

export interface RaahProfileFlags {
  canEditGender: boolean;
  canChangeRole: boolean;
  hasActiveRoute: boolean;
}

export interface RaahMyProfile {
  memberId: number;
  memberNumber: string | null;
  fullName: string;
  photoUrl: string | null;
  photoMediaId: number | null;
  gender: string | null;
  email: string | null;
  mobile: string | null;
  journeyRole: string;
  vehicle: string | null;
  emailVerified: boolean;
  memberStatus: string;
  memberSince: string;
  rating: RaahRatingSummary;
  profileComplete: boolean;
  flags: RaahProfileFlags;
}

export interface RaahActiveRouteSummary {
  routeNumber: string;
  startCity: string;
  endCity: string;
}

export interface RaahPublicLeg {
  points: { order: number; name: string }[];
  days: string[];
  departureTime: string | null;
}

export interface RaahPublicRouteSummary {
  routeNumber: string;
  startCity: string;
  endCity: string;
  going: RaahPublicLeg | null;
  return: RaahPublicLeg | null;
}

export interface RaahPublicProfile {
  memberId: number;
  fullName: string;
  photoUrl: string | null;
  gender: string | null;
  journeyRole: string;
  vehicle: string | null;
  emailVerifiedBadge: boolean;
  rating: RaahRatingSummary;
  memberSince: string;
  currentRoute: RaahPublicRouteSummary | null;
}

export interface RaahProfileOption {
  value: string;
  label: string;
}

export interface RaahProfileOptions {
  vehicleTypes: RaahProfileOption[];
  photoMaxMb: number;
  nameMin: number;
  nameMax: number;
  ratingThreshold: number;
  emailChangeLinkHours: number;
  emailResendCooldownSeconds: number;
}

export interface RaahRoleChangePreflight {
  currentRole: string;
  targetRoles: string[];
  hasActiveRoute: boolean;
  activeRouteSummary: RaahActiveRouteSummary | null;
  willWithdrawLeads: boolean;
  willWithdrawPendingRequests: boolean;
  keepsConnections: boolean;
  requiresVehicle: boolean;
}

export interface RaahPhotoUploadResult {
  mediaId: number;
  photoUrl: string | null;
}

export interface RaahPhotoRemovalResult {
  photoMediaId: number | null;
}

export interface RaahEmailChangeRequested {
  maskedNewEmail: string;
  expiresAtUtc: string;
  message: string;
}

export interface RaahVerifyEmailChangeResponse {
  email: string;
  message: string;
}

export interface RaahRoleChangeResult {
  journeyRole: string;
  vehicle: string | null;
  routeDeactivated: boolean;
  nextStep: string | null;
}

export interface RaahDeactivateAccountResponse {
  message: string;
}

export interface RaahUpdateMyProfileRequest {
  fullName: string;
  mobile: string | null;
}

export interface RaahChangeVehicleRequest {
  vehicleType: string;
}

export interface RaahChangeEmailRequest {
  newEmail: string;
}

export interface RaahVerifyEmailChangeRequest {
  token: string;
}

export interface RaahChangeJourneyRoleRequest {
  newRole: string;
  vehicleType: string | null;
  confirmDeactivateActiveRoute: boolean;
}

export interface RaahDeactivateAccountRequest {
  confirm: boolean;
}
