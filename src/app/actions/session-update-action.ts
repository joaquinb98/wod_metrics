"use server";

import { ZodError } from "zod";
import { type ActionResult, failureResult, successResult } from "@/app/actions/action-result";
import { requireApprovedActionUserId } from "@/lib/auth/session";
import { updateSessionSchema } from "@/lib/validation/session";
import { updateSessionAndRecalculatePr } from "@/server/services/session-update-service";

function mapValidationError(error: ZodError) {
  const firstIssue = error.issues[0];
  return {
    message: firstIssue?.message ?? "Invalid input.",
    code: "VALIDATION_ERROR"
  };
}

export async function updateSessionAction(
  input: unknown
): Promise<ActionResult<Awaited<ReturnType<typeof updateSessionAndRecalculatePr>>>> {
  try {
    const userId = await requireApprovedActionUserId();
    const payload = updateSessionSchema.parse(input);
    const data = await updateSessionAndRecalculatePr({
      userId,
      sessionId: payload.sessionId,
      date: payload.date,
      comment: payload.comment,
      sets: payload.sets
    });

    return successResult(data);
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, error: mapValidationError(error) };
    }

    return failureResult(error);
  }
}
