export type ErrorCode =
  | "INVALID_INPUT"
  | "FILE_TOO_LARGE"
  | "UNSUPPORTED_FILE_TYPE"
  | "UNREADABLE_DOCUMENT"
  | "PASSWORD_PROTECTED_PDF"
  | "OCR_PROVIDER_UNAVAILABLE"
  | "EMPTY_DOCUMENT"
  | "RATE_LIMITED"
  | "AI_PROVIDER_ERROR"
  | "AI_TIMEOUT"
  | "INTERNAL_ERROR";

export interface AppErrorPayload {
  code: ErrorCode;
  message: string;
  retryable: boolean;
  detail?: string;
}

export interface StructuredErrorResponse {
  errorCode: ErrorCode;
  message: string;
  detail?: string;
  error: AppErrorPayload;
}

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly retryable: boolean;
  readonly detail?: string;

  constructor({
    code,
    message,
    statusCode,
    retryable = false,
    detail,
    cause,
  }: {
    code: ErrorCode;
    message: string;
    statusCode: number;
    retryable?: boolean;
    detail?: string;
    cause?: unknown;
  }) {
    super(message, { cause });
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
    this.detail = detail;
  }

  toJSON(): StructuredErrorResponse {
    return {
      errorCode: this.code,
      message: this.message,
      ...(this.detail ? { detail: this.detail } : {}),
      error: {
        code: this.code,
        message: this.message,
        retryable: this.retryable,
        ...(this.detail ? { detail: this.detail } : {}),
      },
    };
  }
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}

export function toHttpErrorResponse(err: unknown): {
  status: number;
  body: StructuredErrorResponse;
} {
  if (isAppError(err)) {
    return { status: err.statusCode, body: err.toJSON() };
  }

  console.error("Unhandled server error:", err);
  const detail = err instanceof Error ? err.name : undefined;
  return {
    status: 500,
    body: {
      errorCode: "INTERNAL_ERROR",
      message: "An unexpected error occurred while processing your request. Please try again.",
      ...(detail ? { detail } : {}),
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred while processing your request. Please try again.",
        retryable: true,
        ...(detail ? { detail } : {}),
      },
    },
  };
}
