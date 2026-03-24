"use server";

import { ZodError } from "zod";
import { requireApprovedActionUserId } from "@/lib/auth/session";
import { createExerciseSchema, deleteExerciseSchema, updateExerciseSchema } from "@/lib/validation/exercise";
import {
  createExercise,
  deleteExercise,
  getExerciseById,
  listExercises,
  updateExercise
} from "@/server/repositories/exercise-repo";
import { failureResult, successResult, type ActionResult } from "@/app/actions/action-result";

function mapValidationError(error: ZodError) {
  const firstIssue = error.issues[0];
  return {
    message: firstIssue?.message ?? "Invalid input.",
    code: "VALIDATION_ERROR"
  };
}

export async function listExercisesAction() {
  try {
    const userId = await requireApprovedActionUserId();
    const data = await listExercises(userId);
    return successResult(data);
  } catch (error) {
    return failureResult(error);
  }
}

export async function getExerciseByIdAction(exerciseId: string) {
  try {
    const userId = await requireApprovedActionUserId();
    const data = await getExerciseById(exerciseId, userId);
    return successResult(data);
  } catch (error) {
    return failureResult(error);
  }
}

export async function createExerciseAction(input: unknown): Promise<ActionResult<Awaited<ReturnType<typeof createExercise>>>> {
  try {
    const userId = await requireApprovedActionUserId();
    const payload = createExerciseSchema.parse(input);
    const data = await createExercise(payload, userId);
    return successResult(data);
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, error: mapValidationError(error) };
    }

    return failureResult(error);
  }
}

export async function updateExerciseAction(input: unknown): Promise<ActionResult<Awaited<ReturnType<typeof updateExercise>>>> {
  try {
    const userId = await requireApprovedActionUserId();
    const payload = updateExerciseSchema.parse(input);
    const data = await updateExercise(payload.id, {
      name: payload.name,
      category: payload.category
    }, userId);
    return successResult(data);
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, error: mapValidationError(error) };
    }

    return failureResult(error);
  }
}

export async function deleteExerciseAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    const userId = await requireApprovedActionUserId();
    const payload = deleteExerciseSchema.parse(input);
    await deleteExercise(payload.id, userId);
    return successResult({ id: payload.id });
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, error: mapValidationError(error) };
    }

    return failureResult(error);
  }
}
