import {
  RaahLeadLegSummary,
  RaahLeadSharedPoint,
  RaahPublicLeg,
} from '@org/shared-models';

const DAY_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const DAY_FULL: Record<string, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
  Monday: 'Monday',
  Tuesday: 'Tuesday',
  Wednesday: 'Wednesday',
  Thursday: 'Thursday',
  Friday: 'Friday',
  Saturday: 'Saturday',
  Sunday: 'Sunday',
};

export function raahMatchTypeLabel(matchType: string | null | undefined): string {
  switch (matchType) {
    case 'FullRoute':
      return 'Full Route';
    case 'UsefulSegment':
      return 'Useful Segment';
    default:
      return 'No match';
  }
}

export function raahMatchTypeIsMatch(matchType: string | null | undefined): boolean {
  return matchType === 'FullRoute' || matchType === 'UsefulSegment';
}

export function raahLegLabel(legType: string | null | undefined): string {
  return legType === 'Return' ? 'Return' : 'Going';
}

export function raahGapLabel(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return '';
  if (minutes <= 0) return 'Same time';
  return minutes === 1 ? '1 minute apart' : `${minutes} minutes apart`;
}

export function raahTimeLabel(value: string | null | undefined): string {
  if (!value) return '';
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!match) return value;
  const hours24 = Number(match[1]);
  const minutes = match[2];
  const suffix = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes} ${suffix}`;
}

export function raahCommonDaysLabel(days: string[] | null | undefined): string {
  if (!days || days.length === 0) return '';
  const ordered = DAY_ORDER.filter((day) => days.includes(day));
  const extra = days.filter((day) => !DAY_ORDER.includes(day));
  const pool = [...ordered, ...extra];
  if (pool.length === DAY_ORDER.length) return 'Every day';
  if (pool.length === 0) return '';

  if (pool.length === 1) return DAY_FULL[pool[0]] ?? pool[0];

  const contiguous = pool.every(
    (day, index) => index === 0 || DAY_ORDER.indexOf(day) === DAY_ORDER.indexOf(pool[index - 1]) + 1,
  );

  if (contiguous && pool.length === 5 && pool[0] === 'Mon' && pool[4] === 'Fri') {
    return 'Mon–Fri';
  }

  return pool.join(', ');
}

export function raahCommonDaysSpoken(days: string[] | null | undefined): string {
  if (!days || days.length === 0) return 'no common days';
  return days.map((day) => DAY_FULL[day] ?? day).join(', ');
}

export function raahSharedPointNames(points: RaahLeadSharedPoint[] | null | undefined): string[] {
  if (!points) return [];
  return points.map((point) => point.name);
}

export function raahSharedPointsLine(points: RaahLeadSharedPoint[] | null | undefined): string {
  const names = raahSharedPointNames(points);
  return names.length ? names.join(', ') : 'No shared points';
}

export function raahTimesLine(leg: {
  viewerDepartureTime: string | null;
  matchedDepartureTime: string | null;
  timeDifferenceMinutes: number;
}): string {
  const viewer = raahTimeLabel(leg.viewerDepartureTime);
  const matched = raahTimeLabel(leg.matchedDepartureTime);
  const gap = raahGapLabel(leg.timeDifferenceMinutes);
  if (!viewer && !matched) return '';
  if (!matched) return viewer;
  if (!viewer) return matched;
  return `${viewer} and ${matched}, ${gap}`;
}

export function raahLegAriaLabel(leg: RaahLeadLegSummary): string {
  const legName = raahLegLabel(leg.legType);
  if (!raahMatchTypeIsMatch(leg.matchType)) {
    return `${legName}, ${raahMatchTypeLabel(leg.matchType)}`;
  }
  const points = leg.sharedPoints?.length ?? 0;
  const days = raahCommonDaysSpoken(leg.commonDays);
  return `${legName}, ${raahMatchTypeLabel(leg.matchType)}, shared points ${points}, common days ${days}, ${raahGapLabel(leg.timeDifferenceMinutes)}`;
}

export function raahRoleWording(
  matchType: string | null | undefined,
  viewerRole: string | null | undefined,
): string {
  const full = matchType === 'FullRoute';
  if (viewerRole === 'Raahi') {
    return full
      ? "Your route covers this Saathi's whole route."
      : 'You share part of this Saathi\'s route.';
  }
  return full ? 'This Raahi covers your whole route.' : 'This Raahi shares part of your route.';
}

export function raahDisplayName(name: string | null | undefined): string {
  return (name ?? '').trim() || 'Member';
}

export function raahInitials(name: string | null | undefined): string {
  const parts = raahDisplayName(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('') || 'M';
}

export function raahCitiesLabel(
  startCity: string | null | undefined,
  endCity: string | null | undefined,
): string {
  const start = (startCity ?? '').trim();
  const end = (endCity ?? '').trim();
  if (start && end) return `${start} → ${end}`;
  return start || end || 'City not set';
}

export function raahPublicPoints(leg: RaahPublicLeg | null | undefined): string[] {
  if (!leg?.points?.length) return [];
  return leg.points
    .slice()
    .sort((a, b) => a.order - b.order)
    .map((point) => point.name);
}

export function raahMatchesShared(name: string, sharedNames: string[]): boolean {
  const needle = name.trim().toLowerCase();
  return sharedNames.some((shared) => shared.trim().toLowerCase() === needle);
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function raahDayLabel(value: string | null | undefined): string {
  if (!value || value === 'Every day') return value ?? '';
  return DAY_FULL[value] ?? value;
}

export function raahDayDotLabel(value: string | null | undefined): string {
  return (value ?? '').slice(0, 3);
}

export function raahDateLabel(value: string | null | undefined): string {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const day = `${parsed.getDate()}`.padStart(2, '0');
  return `${day}-${MONTH_SHORT[parsed.getMonth()]}-${parsed.getFullYear()}`;
}

export function raahDateTimeLabel(value: string | null | undefined): string {
  if (!value) return '';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  const day = `${parsed.getDate()}`.padStart(2, '0');
  const hours = parsed.getHours();
  const minutes = `${parsed.getMinutes()}`.padStart(2, '0');
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hours12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${day}-${MONTH_SHORT[parsed.getMonth()]}-${parsed.getFullYear()}, ${hours12}:${minutes} ${suffix}`;
}

export interface RaahConnectionAction {
  kind: 'connect' | 'pending' | 'review' | 'chat' | 'disabled';
  label: string;
  reason: string | null;
}

export function raahConnectionAction(connection: {
  state: string;
  canConnect: boolean;
  daysLeft: number | null;
  disabledReasonMessage: string | null;
}): RaahConnectionAction {
  switch (connection.state) {
    case 'RequestSentPending':
      return { kind: 'pending', label: 'Request sent · Pending', reason: null };
    case 'RequestReceivedPending':
      return { kind: 'review', label: 'Request received · Review', reason: null };
    case 'Connected':
      return { kind: 'chat', label: 'Connected · Open chat', reason: null };
    case 'CoolOff':
      return {
        kind: 'disabled',
        label: 'Connect',
        reason:
          connection.disabledReasonMessage ??
          (connection.daysLeft
            ? `You can request again in ${connection.daysLeft} ${connection.daysLeft === 1 ? 'day' : 'days'}.`
            : 'You can request this person again later.'),
      };
    case 'Blocked':
      return {
        kind: 'disabled',
        label: 'Connect',
        reason: connection.disabledReasonMessage ?? 'You cannot send a request to this person.',
      };
    case 'Withdrawn':
      return {
        kind: 'disabled',
        label: 'Connect',
        reason: 'This person is no longer available.',
      };
    default:
      if (connection.canConnect) {
        return { kind: 'connect', label: 'Connect', reason: null };
      }
      return {
        kind: 'disabled',
        label: 'Connect',
        reason: connection.disabledReasonMessage ?? 'Connecting is not available yet.',
      };
  }
}

export function raahHistoryEventLabel(eventType: string | null | undefined): string {
  switch (eventType) {
    case 'Created':
      return 'Match found';
    case 'Updated':
      return 'Match recalculated';
    case 'Viewed':
      return 'You viewed this lead';
    case 'Dismissed':
      return 'Lead dismissed';
    case 'Undone':
      return 'Lead restored';
    case 'Requested':
      return 'Request sent';
    case 'RequestClosed':
      return 'Request closed';
    case 'WithdrawnBySystem':
      return 'Lead withdrawn';
    case 'Revived':
      return 'Lead revived';
    default:
      return eventType ?? 'Update';
  }
}
