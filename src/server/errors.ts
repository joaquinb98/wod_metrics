export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly cause?: unknown;

  constructor(message: string, options?: { code?: string; status?: number; cause?: unknown }) {
    super(message);
    this.name = "AppError";
    this.code = options?.code ?? "APP_ERROR";
    this.status = options?.status ?? 500;
    this.cause = options?.cause;
  }
}

export class RepositoryError extends AppError {
  constructor(message: string, options?: { code?: string; cause?: unknown }) {
    super(message, {
      code: options?.code ?? "REPOSITORY_ERROR",
      status: 500,
      cause: options?.cause
    });
    this.name = "RepositoryError";
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, options?: { code?: string }) {
    super(message, {
      code: options?.code ?? "NOT_FOUND",
      status: 404
    });
    this.name = "NotFoundError";
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required.", options?: { code?: string }) {
    super(message, {
      code: options?.code ?? "UNAUTHORIZED",
      status: 401
    });
    this.name = "UnauthorizedError";
  }
}
