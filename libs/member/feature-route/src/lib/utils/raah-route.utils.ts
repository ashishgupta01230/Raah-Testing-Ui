export const RAAH_ROUTE_DAY_ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function raahRouteDaysSummary(days: string[] | null | undefined): string {
  const selected = RAAH_ROUTE_DAY_ORDER.filter((day) => (days ?? []).includes(day));
  if (selected.length === 0) return 'No days chosen';
  if (selected.length === 7) return 'Every day';
  if (selected.length === 5 && selected[0] === 'Mon' && selected[4] === 'Fri') return 'Weekdays';
  if (selected.length === 2 && selected[0] === 'Sat' && selected[1] === 'Sun') return 'Weekends';
  return selected.join(', ');
}

export function raahRouteTimeLabel(value: string | null | undefined): string {
  if (!value) return '';
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!match) return value;
  const hour = Number(match[1]);
  const minute = match[2];
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${minute} ${suffix}`;
}

export function raahRouteStatusLabel(status: string | null | undefined): string {
  switch (status) {
    case 'UnderReview':
      return 'Under review';
    case 'Draft':
      return 'Draft';
    case 'Active':
      return 'Active';
    case 'Inactive':
      return 'Inactive';
    case 'Invalid':
      return 'Needs fixing';
    default:
      return status ?? '';
  }
}

export function raahRouteStatusClass(status: string | null | undefined): string {
  switch (status) {
    case 'Active':
      return 'bg-green-50 text-green-700 ring-green-100';
    case 'Draft':
      return 'bg-slate-50 text-slate-600 ring-slate-200';
    case 'Inactive':
      return 'bg-amber-50 text-amber-700 ring-amber-100';
    case 'Invalid':
      return 'bg-red-50 text-red-700 ring-red-100';
    case 'UnderReview':
      return 'bg-amber-50 text-amber-800 ring-amber-200';
    default:
      return 'bg-slate-50 text-slate-600 ring-slate-200';
  }
}

export function raahRouteTypeClass(routeType: string | null | undefined): string {
  if (routeType === 'Raahi') return 'bg-teal-50 text-teal-700 ring-teal-100';
  if (routeType === 'Saathi') return 'bg-indigo-50 text-indigo-700 ring-indigo-100';
  return 'bg-slate-50 text-slate-600 ring-slate-200';
}

export function raahRouteDate(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function raahRouteLegIsComplete(
  leg: { points: Array<string | { name: string }>; days: string[] } | null | undefined,
  minPoints = 2,
): boolean {
  if (!leg) return false;
  const points = leg.points
    .map((point) => (typeof point === 'string' ? point : point.name))
    .filter((name) => name.trim().length > 0);
  return points.length >= minPoints && (leg.days?.length ?? 0) > 0;
}

export function raahRouteChangeReasonLabel(reason: string | null | undefined): string {
  switch (reason) {
    case 'Created':
      return 'Created';
    case 'DraftSave':
      return 'Draft saved';
    case 'ActiveEdit':
      return 'Edited while active';
    case 'Reactivation':
      return 'Switched on again';
    case 'Deactivation':
      return 'Switched off';
    default:
      return reason ?? '';
  }
}

export function raahRouteCitiesLabel(
  start: { name: string } | null | undefined,
  end: { name: string } | null | undefined,
): string {
  const from = start?.name ?? 'Start city';
  const to = end?.name ?? 'End city';
  return `${from} \u2192 ${to}`;
}

export function raahRouteToMinutes(value: string | null | undefined): number | null {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}
