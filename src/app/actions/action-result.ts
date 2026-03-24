import { AppError } from "@/server/errors";

export type ActionFailure = {
  message: string;
  code: string;
  status?: number;
};

export type ActionResult<TData> =
  | {
      ok: true;
      data: TData;
    }
  | {
      ok: false;
      error: ActionFailure;
    };

export function successResult<TData>(data: TData): ActionResult<TData> {
  return { ok: true, data };
}

export function failureResult<TData = never>(error: unknown): ActionResult<TData> {
  if (error instanceof AppError) {
    return {
      ok: false,
      error: {
        message: error.message,
        code: error.code,
        status: error.status
      }
    };
  }

  if (error instanceof Error) {
    return {
      ok: false,
      error: {
        message: error.message,
        code: "UNKNOWN_ERROR"
      }
    };
  }

  return {
    ok: false,
    error: {
      message: "Unexpected error.",
      code: "UNKNOWN_ERROR"
    }
  };
}
