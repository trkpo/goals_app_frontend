import type { components } from './schema';

export type ApiErrorPayload = components['schemas']['Error'];
export type ErrorCode = components['schemas']['ErrorCode'];
export type ApiFailureCode = ErrorCode | 'NETWORK_ERROR' | 'UNEXPECTED_ERROR';

const RETRY_AFTER_HEADER = 'Retry-After';
const UNEXPECTED_MESSAGE = 'Не удалось выполнить запрос. Попробуйте позже';
const NETWORK_MESSAGE = 'Нет соединения с сервером. Проверьте подключение';

const readRetryAfter = (response?: Response) => {
  const value = response?.headers.get(RETRY_AFTER_HEADER);
  if (!value) {
    return undefined;
  }

  const seconds = Number.parseInt(value, 10);
  return Number.isNaN(seconds) ? undefined : seconds;
};

export class ApiFailure extends Error {
  readonly status: number;
  readonly code: ApiFailureCode;
  readonly field?: string;
  readonly requestId?: string;
  readonly retryAfter?: number;

  constructor(params: {
    message: string;
    status: number;
    code: ApiFailureCode;
    field?: string;
    requestId?: string;
    retryAfter?: number;
    cause?: unknown;
  }) {
    super(params.message, { cause: params.cause });
    this.name = 'ApiFailure';
    this.status = params.status;
    this.code = params.code;
    this.field = params.field;
    this.requestId = params.requestId;
    this.retryAfter = params.retryAfter;
  }

  static fromPayload(payload: ApiErrorPayload, response: Response, cause?: unknown) {
    return new ApiFailure({
      message: payload.message,
      status: response.status,
      code: payload.code,
      field: payload.field ?? undefined,
      requestId: payload.request_id,
      retryAfter: readRetryAfter(response),
      cause,
    });
  }

  static fromResponse(response: Response, cause?: unknown) {
    return new ApiFailure({
      message: UNEXPECTED_MESSAGE,
      status: response.status,
      code: 'UNEXPECTED_ERROR',
      retryAfter: readRetryAfter(response),
      cause,
    });
  }

  static network(cause?: unknown) {
    return new ApiFailure({
      message: NETWORK_MESSAGE,
      status: 0,
      code: 'NETWORK_ERROR',
      cause,
    });
  }

  static unexpected(cause?: unknown) {
    return new ApiFailure({
      message: UNEXPECTED_MESSAGE,
      status: 0,
      code: 'UNEXPECTED_ERROR',
      cause,
    });
  }
}

export const isApiFailure = (error: unknown): error is ApiFailure => error instanceof ApiFailure;

export const toApiFailure = (error: unknown) => {
  if (isApiFailure(error)) {
    return error;
  }

  if (error instanceof TypeError) {
    return ApiFailure.network(error);
  }

  return ApiFailure.unexpected(error);
};

export const getFieldErrors = (error: unknown): Record<string, string> => {
  if (!isApiFailure(error) || !error.field) {
    return {};
  }

  return { [error.field]: error.message };
};

export const shouldRetry = (failureCount: number, error: unknown) => {
  if (failureCount >= 2) {
    return false;
  }

  if (!isApiFailure(error)) {
    return true;
  }

  return error.status === 0 || error.status >= 500;
};

export const unwrap = <T>(result: { data?: T; error?: ApiErrorPayload; response: Response }): T => {
  if (result.error) {
    throw ApiFailure.fromPayload(result.error, result.response);
  }

  if (!result.response.ok) {
    throw ApiFailure.fromResponse(result.response);
  }

  if (result.data === undefined) {
    throw ApiFailure.unexpected();
  }

  return result.data;
};

export const unwrapVoid = (result: { error?: ApiErrorPayload; response: Response }): void => {
  if (result.error) {
    throw ApiFailure.fromPayload(result.error, result.response);
  }

  if (!result.response.ok) {
    throw ApiFailure.fromResponse(result.response);
  }
};
