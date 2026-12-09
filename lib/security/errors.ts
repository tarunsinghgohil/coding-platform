/** Stable error codes returned by the API (docs/04-BACKEND-API.md). */
export const ERROR_STATUS = {
  VALIDATION_FAILED: 400,
  INVALID_JSON: 400,
  UNSUPPORTED_MEDIA_TYPE: 415,
  PAYLOAD_TOO_LARGE: 413,
  FORBIDDEN_ORIGIN: 403,
  RATE_LIMITED: 429,
  NOT_FOUND: 404,
  PROVIDER_NOT_CONFIGURED: 400,
  PROVIDER_AUTH_FAILED: 401,
  PROVIDER_RATE_LIMITED: 429,
  PROVIDER_UNAVAILABLE: 502,
  PROVIDER_TIMEOUT: 504,
  PROVIDER_BAD_OUTPUT: 502,
  PROVIDER_CAPABILITY_MISSING: 400,
  UNSAFE_URL: 400,
  SEALED_INVALID: 400,
  EXECUTION_UNAVAILABLE: 501,
  EXECUTION_FAILED: 502,
  GENERATION_FAILED: 502,
  INTERNAL: 500,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  /** Safe to expose; never include upstream bodies or secrets here. */
  readonly details?: Record<string, unknown>;
  readonly retryable: boolean;

  constructor(code: ErrorCode, message: string, options?: { details?: Record<string, unknown>; retryable?: boolean; cause?: unknown }) {
    super(message, { cause: options?.cause });
    this.name = 'AppError';
    this.code = code;
    this.status = ERROR_STATUS[code];
    this.details = options?.details;
    this.retryable = options?.retryable ?? false;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
