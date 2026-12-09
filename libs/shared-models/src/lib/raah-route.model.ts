export type RaahRouteStatus = 'Draft' | 'Active' | 'Inactive' | 'Invalid' | 'UnderReview';

export type RaahRouteType = 'Saathi' | 'Raahi';

export type RaahLegType = 'Going' | 'Return';

export interface RaahRoutePoint {
  order: number;
  name: string;
}

export interface RaahRouteLeg {
  points: RaahRoutePoint[];
  days: string[];
  departureTime: string | null;
}

export interface RaahRouteCity {
  id: number;
  name: string;
}

export interface RaahRoute {
  routeId: number;
  routeNumber: string;
  status: string;
  routeType: string;
  vehicle: string | null;
  versionNo: number;
  startCity: RaahRouteCity | null;
  endCity: RaahRouteCity | null;
  going: RaahRouteLeg | null;
  return: RaahRouteLeg | null;
  activeSinceUtc: string | null;
  deactivatedAtUtc: string | null;
  canEdit: boolean;
  canActivate: boolean;
  canDeactivate: boolean;
  canReactivate: boolean;
  editBlockedReason: string | null;
}

export interface RaahRouteOptionItem {
  value: string;
  label: string;
}

export interface RaahRouteOptions {
  minPoints: number;
  maxPoints: number;
  maxIntermediate: number;
  days: RaahRouteOptionItem[];
  returnLegRequired: boolean;
  duplicateThreshold: number;
  vehicle: string | null;
  pointMin: number;
  pointMaxLength: number;
}

export interface RaahReviewCheck {
  code: string;
  label: string;
  passed: boolean;
  message: string | null;
  tab: string | null;
}

export interface RaahReviewResult {
  canActivate: boolean;
  checks: RaahReviewCheck[];
  normalizedRoute: RaahRoute | null;
}

export interface RaahPointValidation {
  order: number;
  name: string;
  errorCode: string | null;
  message: string | null;
  conflictsWithOrder: number | null;
}

export interface RaahValidatePointsResult {
  points: RaahPointValidation[];
  hasErrors: boolean;
}

export interface RaahActivationResult {
  status: string;
  versionNo: number;
  routeNumber: string;
  matchingQueued: boolean;
  leadsWithdrawn: number;
}

export interface RaahDeactivationResult {
  status: string;
  leadsWithdrawn: number;
  pendingRequestsWithdrawn: number;
  connectionsKept: boolean;
}

export interface RaahRouteHistoryVersion {
  versionNo: number;
  startCity: RaahRouteCity | null;
  endCity: RaahRouteCity | null;
  activatedAtUtc: string | null;
  deactivatedAtUtc: string | null;
  changeReason: string | null;
}

export interface RaahRouteHistoryItem {
  routeId: number;
  routeNumber: string;
  routeType: string;
  status: string;
  versions: RaahRouteHistoryVersion[];
}

export interface RaahRouteHistory {
  routes: RaahRouteHistoryItem[];
  nextCursor: string | null;
}

export interface RaahCity {
  id: number;
  name: string;
}

export interface RaahCityRequestResult {
  message: string;
}

export interface RaahRouteLegInput {
  points: string[];
  days: string[];
  departureTime: string | null;
}

export interface RaahSaveRouteRequest {
  startCityId: number | null;
  endCityId: number | null;
  going: RaahRouteLegInput;
  return: RaahRouteLegInput | null;
  saveAsDraft: boolean;
}

export interface RaahReviewRouteRequest {
  startCityId: number | null;
  endCityId: number | null;
  going: RaahRouteLegInput;
  return: RaahRouteLegInput | null;
}

export interface RaahValidatePointsRequest {
  legType: string;
  points: string[];
}

export interface RaahDeactivateRouteRequest {
  confirm: boolean;
}

export interface RaahCityRequestRequest {
  cityName: string;
}
