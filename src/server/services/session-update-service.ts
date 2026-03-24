import type { SupabaseClient } from "@supabase/supabase-js";
import { calculateSessionMetrics } from "@/lib/metrics/session-metrics";
import type { SetForMetrics, WeightUnit } from "@/lib/metrics/types";
import { getSessionById, updateSession } from "@/server/repositories/session-repo";
import { listSetsBySessionId, replaceSetsForSession } from "@/server/repositories/set-repo";
import { recalculatePrLogForExercise } from "@/server/services/pr-recalculation";
import type { Database } from "@/types/database";

type DbClient = SupabaseClient<Database>;

type UpdateSessionServiceInput = {
  userId: string;
  sessionId: string;
  date?: string;
  comment?: string | null;
  sets?: Array<{
    reps: number;
    weight?: number | null;
    weightUnit?: WeightUnit;
  }>;
  client?: DbClient;
};

export async function updateSessionAndRecalculatePr(input: UpdateSessionServiceInput) {
  const existingSession = await getSessionById(input.sessionId, input.userId, input.client);
  const updatedSession = await updateSession(
    input.sessionId,
    {
      date: input.date,
      comment: input.comment
    },
    input.userId,
    input.client
  );

  const sets =
    input.sets === undefined
      ? await listSetsBySessionId(input.sessionId, input.userId, input.client)
      : await replaceSetsForSession(
          input.sessionId,
          input.sets.map((setEntry) => ({
            reps: setEntry.reps,
            weight: setEntry.weight ?? null,
            weight_unit: setEntry.weightUnit ?? "kg"
          })),
          input.userId,
          input.client
        );

  const setsForMetrics: SetForMetrics[] = sets.map((setEntry) => ({
    reps: setEntry.reps,
    weight: setEntry.weight,
    weightUnit: setEntry.weight_unit
  }));

  const metrics = calculateSessionMetrics(setsForMetrics);
  const recalculation = await recalculatePrLogForExercise(existingSession.exercise_id, input.userId, input.client);

  return {
    session: updatedSession,
    sets,
    metrics,
    recalculation
  };
}
