import type { SupabaseClient } from "@supabase/supabase-js";
import { calculateDailyMax1Rm } from "@/lib/metrics/session-metrics";
import type { PrEvaluation, SetForMetrics } from "@/lib/metrics/types";
import { createPrLogEntry, getMaxRmValueForExercise } from "@/server/repositories/pr-log-repo";
import type { Database } from "@/types/database";

type DbClient = SupabaseClient<Database>;

type EvaluatePrInput = {
  userId: string;
  exerciseId: string;
  sets: SetForMetrics[];
  client?: DbClient;
};

type DetectAndPersistPrInput = {
  userId: string;
  exerciseId: string;
  sessionId: string;
  sessionDate: string;
  sets: SetForMetrics[];
  client?: DbClient;
};

export async function evaluateSessionPr(input: EvaluatePrInput): Promise<PrEvaluation> {
  const currentValue = calculateDailyMax1Rm(input.sets);
  const previousMax = await getMaxRmValueForExercise(input.exerciseId, input.userId, input.client);

  if (currentValue === null) {
    return {
      isPr: false,
      previousMax,
      currentValue: null
    };
  }

  return {
    isPr: previousMax === null || currentValue > previousMax,
    previousMax,
    currentValue
  };
}

export async function detectAndStorePr(input: DetectAndPersistPrInput) {
  const evaluation = await evaluateSessionPr({
    userId: input.userId,
    exerciseId: input.exerciseId,
    sets: input.sets,
    client: input.client
  });

  if (!evaluation.isPr || evaluation.currentValue === null) {
    return {
      ...evaluation,
      prLogEntry: null
    };
  }

  const prLogEntry = await createPrLogEntry(
    {
      exercise_id: input.exerciseId,
      session_id: input.sessionId,
      rm_value: evaluation.currentValue,
      detected_at: `${input.sessionDate}T00:00:00.000Z`
    },
    input.userId,
    input.client
  );

  return {
    ...evaluation,
    prLogEntry
  };
}
