import type { SupabaseClient } from "@supabase/supabase-js";
import { calculateSessionMetrics } from "@/lib/metrics/session-metrics";
import type { SetForMetrics, WeightUnit } from "@/lib/metrics/types";
import { detectAndStorePr } from "@/server/services/pr-detector";
import { createSessionWithSets } from "@/server/repositories/session-repo";
import type { Database } from "@/types/database";

type DbClient = SupabaseClient<Database>;

type CreateSessionServiceInput = {
  userId: string;
  exerciseId: string;
  date: string;
  comment?: string | null;
  sets: Array<{
    reps: number;
    weight?: number | null;
    weightUnit?: WeightUnit;
  }>;
  client?: DbClient;
};

export async function createSessionWithMetricsAndPr(input: CreateSessionServiceInput) {
  const setPayloads = input.sets.map((setEntry) => ({
    reps: setEntry.reps,
    weight: setEntry.weight ?? null,
    weight_unit: setEntry.weightUnit ?? "kg"
  }));

  const { session, sets } = await createSessionWithSets(
    {
      exercise_id: input.exerciseId,
      date: input.date,
      comment: input.comment ?? null
    },
    setPayloads,
    input.userId,
    input.client
  );

  const setsForMetrics: SetForMetrics[] = sets.map((setEntry) => ({
    reps: setEntry.reps,
    weight: setEntry.weight,
    weightUnit: setEntry.weight_unit
  }));

  const metrics = calculateSessionMetrics(setsForMetrics);
  const prDetection = await detectAndStorePr({
    userId: input.userId,
    exerciseId: input.exerciseId,
    sessionId: session.id,
    sessionDate: input.date,
    sets: setsForMetrics,
    client: input.client
  });

  return {
    session,
    sets,
    metrics,
    prDetection
  };
}
