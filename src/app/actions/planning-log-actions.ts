"use server";

import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import { type ActionResult, failureResult, successResult } from "@/app/actions/action-result";
import { requireApprovedActionUserId } from "@/lib/auth/session";
import { confirmPlanningLogSchema, type ProposedLog } from "@/server/planning/plan-log-parse";
import { createRunWithSplits } from "@/server/repositories/run-repo";
import { createSessionWithMetricsAndPr } from "@/server/services/session-create-service";

function mapValidationError(error: ZodError) {
  const firstIssue = error.issues[0];
  return {
    message: firstIssue?.message ?? "Invalid input.",
    code: "VALIDATION_ERROR"
  };
}

export type ConfirmPlanningLogResult =
  | {
      kind: "strength";
      sessionId: string;
      exerciseId: string;
      href: string;
    }
  | {
      kind: "run";
      runId: string;
      href: string;
    };

export async function confirmPlanningLogAction(
  input: unknown
): Promise<ActionResult<ConfirmPlanningLogResult>> {
  try {
    const userId = await requireApprovedActionUserId();
    const payload = confirmPlanningLogSchema.parse(input);
    const log: ProposedLog = payload.log;

    if (log.kind === "strength") {
      if (!log.exerciseId || log.matchConfidence === "none") {
        return {
          ok: false,
          error: {
            message: `No matching exercise for "${log.exerciseName}". Create it under Exercises, then try again.`,
            code: "EXERCISE_NOT_FOUND"
          }
        };
      }

      const data = await createSessionWithMetricsAndPr({
        userId,
        exerciseId: log.exerciseId,
        date: log.date,
        comment: log.comment,
        sets: log.sets.map((s) => ({
          reps: s.reps,
          weight: s.weight,
          weightUnit: s.weightUnit
        }))
      });

      revalidatePath("/dashboard");
      revalidatePath(`/exercises/${log.exerciseId}`);
      revalidatePath("/planning");

      return successResult({
        kind: "strength",
        sessionId: data.session.id,
        exerciseId: log.exerciseId,
        href: `/sessions/${data.session.id}`
      });
    }

    const { run } = await createRunWithSplits(
      {
        date: log.date,
        run_type: log.runType,
        distance_m: log.distanceM,
        duration_sec: log.durationSec,
        avg_hr: log.avgHr,
        max_hr: log.maxHr,
        notes: log.notes
      },
      log.splits.map((s, i) => ({
        split_index: i + 1,
        distance_m: s.distanceM,
        duration_sec: s.durationSec,
        avg_hr: s.avgHr
      })),
      userId
    );

    revalidatePath("/dashboard");
    revalidatePath("/runs");
    revalidatePath(`/runs/${run.id}`);
    revalidatePath("/planning");

    return successResult({
      kind: "run",
      runId: run.id,
      href: `/runs/${run.id}`
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return { ok: false, error: mapValidationError(error) };
    }
    return failureResult(error);
  }
}
