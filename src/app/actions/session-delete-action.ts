"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { type ActionResult, failureResult, successResult } from "@/app/actions/action-result";
import { requireApprovedActionUserId } from "@/lib/auth/session";
import { deleteSessionSchema } from "@/lib/validation/session";
import { deleteSessionAndRecalculatePr } from "@/server/services/session-delete-service";

function mapValidationError(error: ZodError) {
  const firstIssue = error.issues[0];
  return {
    message: firstIssue?.message ?? "Invalid input.",
    code: "VALIDATION_ERROR"
  };
}

export async function deleteSessionAction(
  input: unknown
): Promise<ActionResult<Awaited<ReturnType<typeof deleteSessionAndRecalculatePr>>>> {
  try {
    const userId = await requireApprovedActionUserId();
    const payload = deleteSessionSchema.parse(input);
    const data = await deleteSessionAndRecalculatePr({
      userId,
      sessionId: payload.sessionId
    });

    revalidatePath(`/exercises/${data.exerciseId}`);
    revalidatePath("/dashboard");

    return successResult(data);
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, error: mapValidationError(error) };
    }

    return failureResult(error);
  }
}
