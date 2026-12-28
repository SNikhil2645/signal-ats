export type ErrorCode =
  | "INVALID_INPUT"
  | "FILE_TOO_LARGE"
  | "UNSUPPORTED_FILE_TYPE"
  | "UNREADABLE_DOCUMENT"
  | "RATE_LIMITED"
  | "AI_PROVIDER_ERROR"
  | "AI_TIMEOUT"
  | "INTERNAL_ERROR";

export interface AppErrorPayload {
  code: ErrorCode;
  message: string;
  retryable: boolean;
}

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly statusCode: number;
  readonly retryable: boolean;

  constructor({
    code,
    message,
    statusCode,
    retryable = false,
    cause,
  }: {
    code: ErrorCode;
    message: string;
    statusCode: number;
    retryable?: boolean;
    cause?: unknown;
  }) {
    super(message, { cause });
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.retryable = retryable;
  }

  toJSON(): { error: AppErrorPayload } {
    return {
      error: {
        code: this.code,
        message: this.message,
        retryable: this.retryable,
      },
    };
  }
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}

export function toHttpErrorResponse(err: unknown): {
  status: number;
  body: { error: AppErrorPayload };
} {
  if (isAppError(err)) {
    return { status: err.statusCode, body: err.toJSON() };
  }

  console.error("Unhandled server error:", err);
  return {
    status: 500,
    body: {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred while analyzing your resume. Please try again.",
        retryable: true,
      },
    },
  };
}
