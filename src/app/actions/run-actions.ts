"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { type ActionResult, failureResult, successResult } from "@/app/actions/action-result";
import { requireApprovedActionUserId } from "@/lib/auth/session";
import { createRunSchema, deleteRunSchema, updateRunSchema } from "@/lib/validation/run";
import {
  createRunWithSplits,
  deleteRunSession,
  updateRunWithSplits
} from "@/server/repositories/run-repo";

function mapValidationError(error: ZodError) {
  const firstIssue = error.issues[0];
  return {
    message: firstIssue?.message ?? "Invalid input.",
    code: "VALIDATION_ERROR"
  };
}

function revalidateRunPaths(runId?: string) {
  revalidatePath("/runs");
  revalidatePath("/dashboard");
  if (runId) {
    revalidatePath(`/runs/${runId}`);
    revalidatePath(`/runs/${runId}/edit`);
  }
}

export async function createRunAction(input: unknown): Promise<ActionResult<{ runId: string }>> {
  try {
    const userId = await requireApprovedActionUserId();
    const payload = createRunSchema.parse(input);
    const { run } = await createRunWithSplits(
      {
        date: payload.date,
        run_type: payload.runType,
        distance_m: payload.distanceM,
        duration_sec: payload.durationSec,
        elev_gain_m: payload.elevGainM ?? null,
        avg_hr: payload.avgHr ?? null,
        max_hr: payload.maxHr ?? null,
        calories: payload.calories ?? null,
        notes: payload.notes ?? null
      },
      payload.splits.map((s, i) => ({
        split_index: i + 1,
        distance_m: s.distanceM,
        duration_sec: s.durationSec,
        avg_hr: s.avgHr ?? null
      })),
      userId
    );

    revalidateRunPaths(run.id);
    return successResult({ runId: run.id });
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, error: mapValidationError(error) };
    }
    return failureResult(error);
  }
}

export async function updateRunAction(input: unknown): Promise<ActionResult<{ runId: string }>> {
  try {
    const userId = await requireApprovedActionUserId();
    const payload = updateRunSchema.parse(input);

    const sessionUpdate: {
      date?: string;
      run_type?: "outdoor" | "indoor" | "intervals";
      distance_m?: number;
      duration_sec?: number;
      elev_gain_m?: number | null;
      avg_hr?: number | null;
      max_hr?: number | null;
      calories?: number | null;
      notes?: string | null;
    } = {};

    if (payload.date !== undefined) sessionUpdate.date = payload.date;
    if (payload.runType !== undefined) sessionUpdate.run_type = payload.runType;
    if (payload.distanceM !== undefined) sessionUpdate.distance_m = payload.distanceM;
    if (payload.durationSec !== undefined) sessionUpdate.duration_sec = payload.durationSec;
    if (payload.elevGainM !== undefined) sessionUpdate.elev_gain_m = payload.elevGainM;
    if (payload.avgHr !== undefined) sessionUpdate.avg_hr = payload.avgHr;
    if (payload.maxHr !== undefined) sessionUpdate.max_hr = payload.maxHr;
    if (payload.calories !== undefined) sessionUpdate.calories = payload.calories;
    if (payload.notes !== undefined) sessionUpdate.notes = payload.notes;

    const splits =
      payload.splits === undefined
        ? undefined
        : payload.splits.map((s, i) => ({
            split_index: i + 1,
            distance_m: s.distanceM,
            duration_sec: s.durationSec,
            avg_hr: s.avgHr ?? null
          }));

    await updateRunWithSplits(payload.runId, sessionUpdate, splits, userId);
    revalidateRunPaths(payload.runId);
    return successResult({ runId: payload.runId });
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, error: mapValidationError(error) };
    }
    return failureResult(error);
  }
}

export async function deleteRunAction(input: unknown): Promise<ActionResult<{ runId: string }>> {
  try {
    const userId = await requireApprovedActionUserId();
    const payload = deleteRunSchema.parse(input);
    await deleteRunSession(payload.runId, userId);
    revalidateRunPaths(payload.runId);
    return successResult({ runId: payload.runId });
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, error: mapValidationError(error) };
    }
    return failureResult(error);
  }
}
