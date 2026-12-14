import type { Elysia } from 'elysia';
import { HttpStatus } from '../utils/http-status';
import { isHttpError, type ErrorDetails } from '../utils/http-error';
import { logServerError, type ErrorBody } from './index';
import { sendDiscordErrorAlert } from '../services/observability/discord-alert';
import {
  reportRequestError,
  type ReportableContext,
} from '../services/observability/error-monitor/plugin';

type FrameworkErrorCode = 'NOT_FOUND' | 'VALIDATION' | 'PARSE' | 'UNKNOWN';

type ErrorLike = {
  message?: string;
  code?: string;
  command?: string;
  constraint_name?: string;
  status?: number;
  details?: ErrorDetails;
  all?: Array<{ path?: string; message?: string; summary?: string }>;
  cause?: unknown;
  name?: string;
  stack?: string;
};

type InfraMapping = {
  status: number;
  code: string;
  message: string;
};

const INTERNAL_MESSAGE = 'Something went wrong. Please try again.';

const pickRequestId = (
  headerRequestId: string | null,
  responseRequestId: string | undefined,
): string => headerRequestId || responseRequestId || crypto.randomUUID();

const toErrorLike = (error: object | null | undefined): ErrorLike => {
  if (!error) return {};
  return error as ErrorLike;
};

const readNestedCode = (value: unknown, depth = 0): string | undefined => {
  if (!value || typeof value !== 'object' || depth > 4) return undefined;
  const candidate = value as { code?: unknown; cause?: unknown };
  if (typeof candidate.code === 'string' && candidate.code.trim().length > 0) {
    return candidate.code;
  }
  return readNestedCode(candidate.cause, depth + 1);
};

const readNestedMessage = (value: unknown, depth = 0): string | undefined => {
  if (!value || typeof value !== 'object' || depth > 4) return undefined;
  const candidate = value as { message?: unknown; cause?: unknown };
  if (typeof candidate.message === 'string' && candidate.message.trim().length > 0) {
    return candidate.message;
  }
  return readNestedMessage(candidate.cause, depth + 1);
};

const bookingMergeConflicts: Record<string, string> = {
  customer_booking_merge_locked:
    'Phone numbers, type and active status are locked for merged booking profiles.',
  customer_booking_merge_phone_owned: 'A customer already owns this number for new bookings.',
  parcel_booking_customer_merged:
    'A customer was merged for future bookings. Look up the telephone again.',
};

function findBookingMergeConflict(error: unknown, depth = 0): string | undefined {
  if (!error || typeof error !== 'object' || depth > 4) return undefined;
  const { constraint_name, cause } = error as ErrorLike;
  return (
    (constraint_name ? bookingMergeConflicts[constraint_name] : undefined) ??
    findBookingMergeConflict(cause, depth + 1)
  );
}

const toInfraMapping = (err: ErrorLike): InfraMapping => {
  const infraCode = err.code ?? readNestedCode(err.cause);
  const infraMessage = err.message ?? readNestedMessage(err.cause) ?? '';
  const infraCommand =
    typeof err.command === 'string'
      ? err.command
      : err.cause &&
          typeof err.cause === 'object' &&
          'command' in (err.cause as Record<string, unknown>)
        ? String((err.cause as Record<string, unknown>).command ?? '')
        : '';

  if (infraCode === '23505') {
    return {
      status: HttpStatus.CONFLICT,
      code: 'UNIQUE_VIOLATION',
      message:
        findBookingMergeConflict(err) ?? 'A record with the same unique value already exists.',
    };
  }
  if (infraCode === '23503') {
    return {
      status: HttpStatus.CONFLICT,
      code: 'FOREIGN_KEY_VIOLATION',
      message: 'A related record is missing or invalid.',
    };
  }
  if (infraCode === 'ESOCKET' || infraCommand === 'CONN') {
    return {
      status: HttpStatus.BAD_GATEWAY,
      code: 'UPSTREAM_UNAVAILABLE',
      message: 'A dependent service is temporarily unavailable.',
    };
  }
  if (
    infraCode === 'CONNECT_TIMEOUT' ||
    infraCode === 'ETIMEDOUT' ||
    infraCode === 'ECONNREFUSED' ||
    infraCode === 'EHOSTUNREACH' ||
    infraCode === 'ENETUNREACH' ||
    /connect timeout/i.test(infraMessage)
  ) {
    return {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      code: 'UPSTREAM_UNAVAILABLE',
      message: 'A dependent service is temporarily unavailable.',
    };
  }
  if (infraCode === '42883') {
    return {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      code: 'POSTGIS_NOT_ENABLED',
      message: 'Geospatial features are unavailable. Please enable PostGIS.',
    };
  }

  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    code: 'INTERNAL_SERVER_ERROR',
    message: INTERNAL_MESSAGE,
  };
};

const extractValidationDetails = (err: ErrorLike): ErrorDetails | undefined => {
  if (Array.isArray(err.all) && err.all.length > 0) {
    const fields = err.all
      .map((issue) => {
        const fieldPath = issue.path ?? '';
        const fieldMessage = issue.summary ?? issue.message ?? '';
        if (!fieldMessage) return null;
        return fieldPath ? `${fieldPath}: ${fieldMessage}` : fieldMessage;
      })
      .filter((item): item is string => item !== null);

    if (fields.length > 0) return { fields };
  }

  if (typeof err.cause === 'string' && err.cause.length > 0) {
    return { cause: err.cause };
  }

  return undefined;
};

const buildErrorBody = (params: {
  code: string;
  message: string;
  status: number;
  requestId: string;
  path: string;
  method: string;
  details?: ErrorDetails;
}): ErrorBody => ({
  error: {
    code: params.code,
    message: params.message,
    status: params.status,
    requestId: params.requestId,
    path: params.path,
    method: params.method,
    timestamp: new Date().toISOString(),
    details: params.details,
  },
});

const sanitizeMessage = (value: string | undefined, fallback: string): string => {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
};

export function errorHandler(app: Elysia) {
  return app.onError((ctx) => {
    const { code, error, set, request } = ctx;
    const path = new URL(request.url).pathname;
    const requestId = pickRequestId(
      request.headers.get('x-request-id'),
      set.headers['x-request-id']?.toString(),
    );
    const method = request.method;
    const frameworkCode = (code as FrameworkErrorCode) || 'UNKNOWN';

    if (frameworkCode === 'NOT_FOUND') {
      set.status = HttpStatus.NOT_FOUND;
      return buildErrorBody({
        code: 'ROUTE_NOT_FOUND',
        message: 'The requested route was not found.',
        status: HttpStatus.NOT_FOUND,
        requestId,
        path,
        method,
      });
    }

    if (frameworkCode === 'VALIDATION') {
      const err = toErrorLike(typeof error === 'object' ? error : null);
      set.status = HttpStatus.BAD_REQUEST;
      return buildErrorBody({
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed. Check the provided input.',
        status: HttpStatus.BAD_REQUEST,
        requestId,
        path,
        method,
        details: extractValidationDetails(err),
      });
    }

    if (frameworkCode === 'PARSE') {
      set.status = HttpStatus.BAD_REQUEST;
      return buildErrorBody({
        code: 'INVALID_REQUEST_BODY',
        message: 'Request body could not be parsed. Ensure the payload format is valid.',
        status: HttpStatus.BAD_REQUEST,
        requestId,
        path,
        method,
      });
    }

    if (typeof error === 'object' && isHttpError(error)) {
      const message = sanitizeMessage(error.message, 'Request failed.');
      set.status = error.status;
      logServerError({
        status: error.status,
        requestId,
        path,
        method,
        frameworkCode,
        publicCode: 'HTTP_ERROR',
        publicMessage: message,
        originalMessage: error.message,
        details: error.details,
        stack: (error as { stack?: string }).stack,
        cause: (error as { cause?: unknown }).cause,
      });
      reportRequestError(ctx as unknown as ReportableContext, error, error.status, requestId);
      void sendDiscordErrorAlert({
        status: error.status,
        requestId,
        path,
        method,
        frameworkCode,
        publicCode: 'HTTP_ERROR',
        publicMessage: message,
        originalMessage: error.message,
        timestamp: new Date().toISOString(),
      });
      return buildErrorBody({
        code: 'HTTP_ERROR',
        message,
        status: error.status,
        requestId,
        path,
        method,
        details: error.details,
      });
    }

    const err = toErrorLike(typeof error === 'object' ? error : null);
    const mapped = toInfraMapping(err);
    set.status = mapped.status;
    logServerError({
      status: mapped.status,
      requestId,
      path,
      method,
      frameworkCode,
      publicCode: mapped.code,
      publicMessage: mapped.message,
      originalMessage: err.message,
      originalCode: err.code ?? readNestedCode(err.cause),
      stack: err.stack,
      details: err.details,
      cause: err.cause,
    });
    reportRequestError(ctx as unknown as ReportableContext, error, mapped.status, requestId);
    void sendDiscordErrorAlert({
      status: mapped.status,
      requestId,
      path,
      method,
      frameworkCode,
      publicCode: mapped.code,
      publicMessage: mapped.message,
      originalCode: err.code ?? readNestedCode(err.cause),
      originalMessage: err.message,
      timestamp: new Date().toISOString(),
    });

    return buildErrorBody({
      code: mapped.code,
      message: mapped.message,
      status: mapped.status,
      requestId,
      path,
      method,
    });
  });
}
