import type { SupabaseClient } from "@supabase/supabase-js";
import { calculateDailyMax1Rm } from "@/lib/metrics/session-metrics";
import { listSessionsByExerciseId } from "@/server/repositories/session-repo";
import { listSetsBySessionId } from "@/server/repositories/set-repo";
import { replacePrLogsForExercise } from "@/server/repositories/pr-log-repo";
import type { Database, DbInsert } from "@/types/database";

type DbClient = SupabaseClient<Database>;

type RecalculatePrLogResult = {
  exerciseId: string;
  processedSessions: number;
  prCount: number;
};

function toDetectedAt(sessionDate: string): string {
  return `${sessionDate}T00:00:00.000Z`;
}

export async function recalculatePrLogForExercise(
  exerciseId: string,
  userId: string,
  client?: DbClient
): Promise<RecalculatePrLogResult> {
  const sessions = await listSessionsByExerciseId(exerciseId, userId, client);
  const chronologicalSessions = [...sessions].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date.localeCompare(b.date);
    }

    if (a.created_at !== b.created_at) {
      return a.created_at.localeCompare(b.created_at);
    }

    return a.id.localeCompare(b.id);
  });

  let runningMax: number | null = null;
  const nextPrLogs: Omit<DbInsert<"pr_log">, "user_id">[] = [];

  for (const session of chronologicalSessions) {
    const sets = await listSetsBySessionId(session.id, userId, client);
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

    if (runningMax === null || dailyMax1Rm > runningMax) {
      runningMax = dailyMax1Rm;
      nextPrLogs.push({
        id: session.id,
        exercise_id: exerciseId,
        session_id: session.id,
        rm_value: dailyMax1Rm,
        detected_at: toDetectedAt(session.date)
      });
    }
  }

  await replacePrLogsForExercise(exerciseId, nextPrLogs, userId, client);
  return {
    exerciseId,
    processedSessions: chronologicalSessions.length,
    prCount: nextPrLogs.length
  };
}
