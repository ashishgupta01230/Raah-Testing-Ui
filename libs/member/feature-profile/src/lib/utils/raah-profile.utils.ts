import { HttpErrorResponse } from '@angular/common/http';
import { RaahRatingSummary } from '@org/shared-models';

export function raahInitials(name: string | null | undefined): string {
  const parts = (name ?? '')
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`.toUpperCase();
}

export function raahRatingText(rating: RaahRatingSummary | null | undefined): string {
  if (!rating || rating.isNewMember || rating.average === null || rating.average === undefined) {
    return 'New member';
  }
  const reviews = rating.count === 1 ? 'rating' : 'ratings';
  return `\u2605 ${rating.average.toFixed(1)} (${rating.count} ${reviews})`;
}

export function raahFormatMonthYear(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}

export function raahFormatDate(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function raahFormatDeparture(value: string | null | undefined): string {
  if (!value) return '';
  const match = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!match) return value;
  const hour = Number(match[1]);
  const minute = match[2];
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${minute} ${suffix}`;
}

export function raahMaskEmail(email: string | null | undefined): string {
  if (!email) return '';
  const atIndex = email.indexOf('@');
  if (atIndex <= 0) return email;
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex);
  const visible = local.slice(0, 1);
  const hidden = '\u2022'.repeat(Math.max(2, local.length - 1));
  return `${visible}${hidden}${domain}`;
}

export function raahRoleChipClass(role: string | null | undefined): string {
  if (role === 'Raahi') return 'bg-teal-50 text-teal-700 ring-teal-100';
  if (role === 'Saathi') return 'bg-indigo-50 text-indigo-700 ring-indigo-100';
  return 'bg-slate-50 text-slate-600 ring-slate-200';
}

export function raahVehicleLabel(vehicle: string | null | undefined): string {
  return vehicle ?? '\u2014';
}

function errorBody(error: unknown): Record<string, unknown> | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  const body: unknown = error.error;
  if (body && typeof body === 'object' && !Array.isArray(body)) {
    return body as Record<string, unknown>;
  }
  return null;
}

export function raahErrorCode(error: unknown): string | null {
  const body = errorBody(error);
  if (!body) return null;
  const raw = body['code'] ?? body['errorCode'];
  return typeof raw === 'string' && raw.length > 0 ? raw : null;
}

export function raahErrorDetails(error: unknown): Record<string, unknown> | null {
  const body = errorBody(error);
  if (!body) return null;
  const details = body['details'];
  if (details && typeof details === 'object' && !Array.isArray(details)) {
    return details as Record<string, unknown>;
  }
  return null;
}

export function raahErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'You are offline. Check your connection and try again.';
    }
    const body = errorBody(error);
    const raw = body?.['message'] ?? body?.['errorDescription'];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      return raw;
    }
  }
  return fallback;
}

export function raahRetryAfterSeconds(error: unknown): number | null {
  const details = raahErrorDetails(error);
  const raw = details?.['retryAfterSeconds'];
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}
