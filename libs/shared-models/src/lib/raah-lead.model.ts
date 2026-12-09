import type { RaahRatingSummary, RaahPublicRouteSummary } from './raah-profile.model';
import type { RaahLegType } from './raah-route.model';

export type RaahLeadStatus = 'New' | 'Viewed' | 'Dismissed' | 'Requested' | 'WithdrawnBySystem';

export type RaahMatchType = 'None' | 'FullRoute' | 'UsefulSegment' | 'NoMatch';

export type RaahLeadLegState = 'Matched' | 'NoMatch' | 'NotEntered';

export type RaahLeadConnectionStateName =
  | 'None'
  | 'RequestSentPending'
  | 'RequestReceivedPending'
  | 'Connected'
  | 'CoolOff'
  | 'Blocked'
  | 'Withdrawn';

export interface RaahPublicMemberCard {
  memberId: number;
  fullName: string;
  photoUrl: string | null;
  gender: string | null;
  journeyRole: string | null;
  vehicle: string | null;
  emailVerifiedBadge: boolean;
  rating: RaahRatingSummary;
  memberSince: string | null;
}

export interface RaahPublicMemberProfile extends RaahPublicMemberCard {
  currentRoute: RaahPublicRouteSummary | null;
}

export interface RaahLeadSharedPoint {
  order: number;
  name: string;
  matchedName: string;
}

export interface RaahLeadLegSummary {
  legType: RaahLegType | string;
  legState: RaahLeadLegState | string;
  matchType: RaahMatchType | string;
  matchLabel: string | null;
  sharedPoints: RaahLeadSharedPoint[];
  commonDays: string[];
  viewerDepartureTime: string | null;
  matchedDepartureTime: string | null;
  timeDifferenceMinutes: number;
}

export interface RaahLeadConnectionState {
  state: RaahLeadConnectionStateName | string;
  canConnect: boolean;
  daysLeft: number | null;
  disabledReasonCode: string | null;
  disabledReasonMessage: string | null;
  incomingConnectionId: number | null;
  outgoingConnectionId: number | null;
}

export interface RaahLeadCities {
  startCity: string | null;
  endCity: string | null;
}

export interface RaahLeadListItem {
  leadId: number;
  leadNumber: string;
  status: RaahLeadStatus | string;
  matchedMember: RaahPublicMemberCard;
  cities: RaahLeadCities;
  viewerRole: string | null;
  legs: RaahLeadLegSummary[];
  connection: RaahLeadConnectionState;
}

export interface RaahLeadListMeta {
  roleHeading: string | null;
  totalAvailable: number;
  totalFiltered: number;
  shown: number;
  pageSize: number;
  hasMore: boolean;
  nextCursor: string | null;
  filters: {
    legEnabled: boolean;
    genderEnabled: boolean;
  };
  applied: {
    leg: string | null;
    gender: string | null;
  };
  memberRestricted: boolean;
  restrictedUntil: string | null;
}

export interface RaahLeadListResponse {
  items: RaahLeadListItem[];
  meta: RaahLeadListMeta;
}

export interface RaahLeadWhyMatch {
  legType: RaahLegType | string;
  matchType: RaahMatchType | string;
  matchLabel: string | null;
  sharedPoints: RaahLeadSharedPoint[];
  commonDays: string[];
  viewerDepartureTime: string | null;
  matchedDepartureTime: string | null;
  timeDifferenceMinutes: number;
  summaryLine: string | null;
}

export interface RaahLeadActions {
  canDismiss: boolean;
  canUndoDismiss: boolean;
  canConnect: boolean;
  canReport: boolean;
  canBlock: boolean;
}

export interface RaahLeadDetail extends RaahLeadListItem {
  matchedMember: RaahPublicMemberProfile;
  viewerRoute: RaahPublicRouteSummary | null;
  matchedRoute: RaahPublicRouteSummary | null;
  whyThisMatch: {
    perLeg: RaahLeadWhyMatch[];
    summaryLines: string[];
  };
  actions: RaahLeadActions;
}

export interface RaahDismissResult {
  leadId: number;
  status: string;
}

export interface RaahUndoDismissResult {
  leadId: number;
  status: string;
}

export interface RaahConnectPreflight {
  canConnect: boolean;
  state: RaahLeadConnectionStateName | string;
  disabledReasonCode: string | null;
  disabledReasonMessage: string | null;
  requestMessage: string | null;
  matchedMemberName: string | null;
  incomingConnectionId: number | null;
  outgoingConnectionId: number | null;
  daysLeft: number | null;
}

export interface RaahConnectResult {
  connectionId: number;
  connectionNumber: string | null;
  connectionStatus: string;
  leadStatus: string;
}

export interface RaahLeadHistoryItem {
  occurredOnUtc: string;
  eventType: string;
  actor: string;
  detail: string | null;
}

export type RaahLegFilter = 'any' | 'going' | 'return';

export type RaahGenderFilter = 'any' | 'male' | 'female';

export interface RaahLeadListQuery {
  leg?: RaahLegFilter;
  gender?: RaahGenderFilter;
  limit?: number;
  cursor?: string;
}
