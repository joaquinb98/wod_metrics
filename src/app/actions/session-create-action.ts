"use server";

import { ZodError } from "zod";
import { type ActionResult, failureResult, successResult } from "@/app/actions/action-result";
import { requireApprovedActionUserId } from "@/lib/auth/session";
import { createSessionSchema } from "@/lib/validation/session";
import { createSessionWithMetricsAndPr } from "@/server/services/session-create-service";

function mapValidationError(error: ZodError) {
  const firstIssue = error.issues[0];
  return {
    message: firstIssue?.message ?? "Invalid input.",
    code: "VALIDATION_ERROR"
  };
}

export async function createSessionAction(
  input: unknown
): Promise<ActionResult<Awaited<ReturnType<typeof createSessionWithMetricsAndPr>>>> {
  try {
    const userId = await requireApprovedActionUserId();
    const payload = createSessionSchema.parse(input);
    const data = await createSessionWithMetricsAndPr({
      userId,
      exerciseId: payload.exerciseId,
      date: payload.date,
      comment: payload.comment ?? null,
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
