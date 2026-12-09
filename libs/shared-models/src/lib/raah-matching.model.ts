export interface RaahMatchMixLeg {
  full: number;
  segment: number;
}

export interface RaahMatchMix {
  going: RaahMatchMixLeg;
  return: RaahMatchMixLeg;
}

export interface RaahSupplyDemand {
  saathiRoutes: number;
  raahiRoutes: number;
}

export interface RaahCityHealth {
  city: string;
  saathiRoutes: number;
  raahiRoutes: number;
  leads: number;
}

export interface RaahStopUsage {
  name: string;
  count: number;
}

export interface RaahUnmatchedStop {
  name: string;
  variants: string[];
  routeCount: number;
}

export interface RaahMatchingHealth {
  noLeadRoutes: number;
  leadsPerRoute: number;
  leadToRequestRate: number;
  requestToAcceptRate: number;
  avgHoursToAnswer: number;
  matchMix: RaahMatchMix;
  supplyDemand: RaahSupplyDemand;
  byCity: RaahCityHealth[];
  mostUsedStops: RaahStopUsage[];
  unmatchedStops: RaahUnmatchedStop[];
}

export interface RaahRecalculateResult {
  runId: number;
  status: string;
  message: string | null;
}

export interface RaahMatchingRun {
  runId: number;
  status: string;
  routesEvaluated: number;
  leadsCreated: number;
  leadsUpdated: number;
  leadsWithdrawn: number;
  startedAt: string | null;
  completedAt: string | null;
  errorSummary: string | null;
}

export interface RaahSampleLegInput {
  startCity: string;
  endCity: string;
  points: string[];
  days: string[];
  departureTime: string;
}

export interface RaahTestMatchRequest {
  saathi: RaahSampleLegInput;
  raahi: RaahSampleLegInput;
}

export interface RaahTestMatchCheck {
  code: string;
  label: string;
  passed: boolean;
  detail: string | null;
}

export interface RaahTestMatchPointPair {
  forOrder: number;
  forName: string;
  matchedOrder: number;
  matchedName: string;
  similarity: number;
}

export interface RaahTestMatchLeg {
  legType: string;
  passed: boolean;
  checks: RaahTestMatchCheck[];
  pointPairs: RaahTestMatchPointPair[];
  classification: string | null;
}

export interface RaahTestMatchResult {
  eligible: boolean;
  eligibilityChecks: RaahTestMatchCheck[];
  legs: RaahTestMatchLeg[];
  result: string;
}

export type RaahConfigValue = string | number | boolean | string[] | null;

export interface RaahConfigAllowedRange {
  min: number | null;
  max: number | null;
  maxFromKey: string | null;
  minFromKey: string | null;
  options: string[] | null;
  unit: string | null;
}

export interface RaahConfigSetting {
  key: string;
  label: string;
  description: string | null;
  valueType: string;
  value: RaahConfigValue;
  displayValue: string | null;
  defaultValue: RaahConfigValue;
  displayDefault: string | null;
  allowedRange: RaahConfigAllowedRange | null;
  isChanged: boolean;
  isEditable: boolean;
  requiresExtraConfirmation: boolean;
  note: string | null;
}

export interface RaahConfigGroup {
  group: string;
  groupLabel: string;
  description: string | null;
  settings: RaahConfigSetting[];
}

export interface RaahConfigScreen {
  groups: RaahConfigGroup[];
  lastSavedOnUtc: string | null;
  lastSavedBy: string | null;
  canRecalculate: boolean;
  pendingDraftLegalCount: number;
  sampleLegalAlert: boolean;
}

export interface RaahSaveConfigChange {
  key: string;
  value: RaahConfigValue;
}

export interface RaahSaveConfigRequest {
  changes: RaahSaveConfigChange[];
  remark?: string | null;
  acknowledgedSecurity?: boolean;
}

export interface RaahSaveConfigResult {
  changedKeys: string[];
  batchId: string;
  changedOnUtc: string;
  screen: RaahConfigScreen;
  message: string;
}

export interface RaahNewLeadsPreviewItem {
  leadId: number;
  fullName: string;
  goingMatchType: string;
  returnMatchType: string;
}

export interface RaahNewLeadsBlock {
  total: number;
  going: number;
  ret: number;
  heading: string;
  top: RaahNewLeadsPreviewItem[];
}

export const RAAH_MATCHING_SETTING_KEYS = {
  timeTolerance: 'CFG-1',
  minSharedPoints: 'CFG-4',
  textThreshold: 'CFG-22',
  returnLegMandatory: 'CFG-19',
} as const;
