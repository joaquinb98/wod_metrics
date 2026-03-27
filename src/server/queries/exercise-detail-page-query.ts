import { calculateDailyMax1Rm, calculateSessionMetrics } from "@/lib/metrics/session-metrics";
import { getExerciseById } from "@/server/repositories/exercise-repo";
import { listPrLogsByExerciseId } from "@/server/repositories/pr-log-repo";
import { listSessionsByExerciseId } from "@/server/repositories/session-repo";
import { listSetsGroupedBySessionIds } from "@/server/repositories/set-repo";
import type { DbRow } from "@/types/database";
import type { ExerciseHistoryItem } from "@/server/queries/exercise-history-query";
import type { ExerciseProgressPoint } from "@/server/queries/exercise-progress-query";

/**
 * Single round-trip for exercise detail page: avoids duplicate session/set queries
 * (and Supabase rate limits) from parallel getExerciseHistory + getExerciseProgress.
 */
export async function getExerciseDetailPageData(exerciseId: string, userId: string): Promise<{
  exercise: DbRow<"exercise">;
  history: ExerciseHistoryItem[];
  progressPoints: ExerciseProgressPoint[];
}> {
  const exercise = await getExerciseById(exerciseId, userId);
  const sessions = await listSessionsByExerciseId(exerciseId, userId);
  const sessionIds = sessions.map((s) => s.id);

  const [prLogs, setsBySession] = await Promise.all([
    listPrLogsByExerciseId(exerciseId, userId),
    listSetsGroupedBySessionIds(sessionIds, userId)
  ]);

  const history: ExerciseHistoryItem[] = sessions.map((session) => {
    const sets = setsBySession.get(session.id) ?? [];
    const metrics = calculateSessionMetrics(
      sets.map((setEntry) => ({
        reps: setEntry.reps,
        weight: setEntry.weight,
        weightUnit: setEntry.weight_unit
      }))
    );

    return { session, sets, metrics };
  });

  const prSessionIds = new Set(prLogs.map((entry) => entry.session_id));
  const chronological = [...sessions].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date.localeCompare(b.date);
    }
    if (a.created_at !== b.created_at) {
      return a.created_at.localeCompare(b.created_at);
    }
    return a.id.localeCompare(b.id);
  });

  const progressPoints: ExerciseProgressPoint[] = [];

  for (const session of chronological) {
    const sets = setsBySession.get(session.id) ?? [];
    const dailyMax1Rm = calculateDailyMax1Rm(
      sets.map((setEntry) => ({
        reps: setEntry.reps,
        weight: setEntry.weight,
        weightUnit: setEntry.weight_unit
      }))
    );

    if (dailyMax1Rm === null) {
      continue;
    }

    progressPoints.push({
      sessionId: session.id,
      date: session.date,
      dailyMax1RmKg: dailyMax1Rm,
      isPr: prSessionIds.has(session.id),
      setDetails: sets.map((setEntry) => ({
        reps: setEntry.reps,
        weight: setEntry.weight,
        weightUnit: setEntry.weight_unit
      }))
    });
  }

  return { exercise, history, progressPoints };
}
