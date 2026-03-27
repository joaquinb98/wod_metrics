import { calculateSessionMetrics } from "@/lib/metrics/session-metrics";
import { getExerciseById } from "@/server/repositories/exercise-repo";
import { listSessionsByExerciseId } from "@/server/repositories/session-repo";
import { listSetsGroupedBySessionIds } from "@/server/repositories/set-repo";
import type { DbRow } from "@/types/database";

export type ExerciseHistoryItem = {
  session: DbRow<"session">;
  sets: DbRow<"set">[];
  metrics: ReturnType<typeof calculateSessionMetrics>;
};

export async function getExerciseHistory(exerciseId: string, userId: string): Promise<{
  exercise: DbRow<"exercise">;
  history: ExerciseHistoryItem[];
}> {
  const exercise = await getExerciseById(exerciseId, userId);
  const sessions = await listSessionsByExerciseId(exerciseId, userId);
  const setsBySession = await listSetsGroupedBySessionIds(
    sessions.map((s) => s.id),
    userId
  );

  const history = sessions.map((session) => {
    const sets = setsBySession.get(session.id) ?? [];
    const metrics = calculateSessionMetrics(
      sets.map((setEntry) => ({
        reps: setEntry.reps,
        weight: setEntry.weight,
        weightUnit: setEntry.weight_unit
      }))
    );

    return {
      session,
      sets,
      metrics
    };
  });

  return { exercise, history };
}
