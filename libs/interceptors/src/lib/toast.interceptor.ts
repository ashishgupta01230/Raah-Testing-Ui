import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, map, throwError } from 'rxjs';
import { ToastService } from '@org/ui';

const ERROR_MESSAGES: Record<number, string> = {
  0: 'Connection failed. Please check your internet connection and try again.',
  400: 'Invalid request. Please check your input and try again.',
  403: 'Access denied. You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  409: 'A conflict occurred. The record may already exist.',
  422: 'Validation failed. Please review the form and try again.',
  500: 'Something went wrong on our end. Please try again later.',
  502: 'Service temporarily unavailable. Please try again shortly.',
  503: 'Service is under maintenance. Please try again later.',
};

function parseBody(raw: unknown): Record<string, unknown> | null {
  if (raw && typeof raw === 'object') return raw as Record<string, unknown>;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    } catch { /* not JSON */ }
  }
  return null;
}

function extractMessage(raw: unknown): string | null {
  if (typeof raw === 'string' && raw.length > 0) return raw;
  if (raw && typeof raw === 'object' && 'message' in raw) {
    const inner = (raw as Record<string, unknown>)['message'];
    if (typeof inner === 'string' && inner.length > 0) return inner;
  }
  return null;
}

function getMessageType(raw: unknown): 'success' | 'error' | 'warning' {
  if (raw && typeof raw === 'object' && 'messageType' in raw) {
    const t = (raw as Record<string, unknown>)['messageType'];
    if (typeof t === 'string') {
      const lower = t.toLowerCase();
      if (lower === 'success') return 'success';
      if (lower === 'warning') return 'warning';
    }
    if (typeof t === 'number') {
      if (t === 1) return 'success';
      if (t === 3) return 'error';
    }
  }
  return 'error';
}

function getErrorMessage(error: HttpErrorResponse): string {
  if (error.status === 0 || error.error instanceof ProgressEvent) {
    return ERROR_MESSAGES[0];
  }

  const body = parseBody(error.error) ?? parseBody(error.message);
  if (body) {
    const msg = extractMessage(body['message']);
    if (msg) return msg;
    if (typeof body['title'] === 'string' && body['title']) return body['title'];
    if (typeof body['errorDescription'] === 'string' && body['errorDescription']) {
      return 'An error occurred. Please try again.';
    }
  }

  return ERROR_MESSAGES[error.status] ?? 'An unexpected error occurred. Please try again.';
}

function isApiResponse(body: unknown): body is Record<string, unknown> {
  return (
    body !== null &&
    typeof body === 'object' &&
    'data' in body &&
    'errorCode' in body
  );
}

export const toastInterceptor: HttpInterceptorFn = (req, next) => {
  const toastService = inject(ToastService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        return throwError(() => error);
      }

      const message = getErrorMessage(error);
      toastService.show(message, 'error');

      return throwError(() => error);
    }),
    map((event) => {
      if (!(event instanceof HttpResponse)) {
        return event;
      }

      const contentType: string | null =
        event.headers.get('content-type') ?? event.headers.get('Content-Type');

      if (contentType?.toLowerCase().includes('application/pdf')) {
        return event;
      }

      const body = event.body;

      if (body instanceof Blob || body instanceof ArrayBuffer) {
        return event;
      }

      if (!isApiResponse(body)) {
        return event;
      }

      const msg = extractMessage(body['message']);
      if (msg) {
        const toastType = body['errorCode'] === 0 ? 'success' : getMessageType(body['message']);
        toastService.show(msg, toastType);
      }

      return event.clone({ body: body['data'] });
    }),
  );
};
