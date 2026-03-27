import { calculateDailyMax1Rm } from "@/lib/metrics/session-metrics";
import { listPrLogsByExerciseId } from "@/server/repositories/pr-log-repo";
import { listSessionsByExerciseId } from "@/server/repositories/session-repo";
import { listSetsGroupedBySessionIds } from "@/server/repositories/set-repo";

export type ExerciseProgressPoint = {
  sessionId: string;
  date: string;
  dailyMax1RmKg: number;
  isPr: boolean;
  setDetails: Array<{
    reps: number;
    weight: number | null;
    weightUnit: "kg" | "lb";
  }>;
};

export async function getExerciseProgress(exerciseId: string, userId: string): Promise<ExerciseProgressPoint[]> {
  const [sessions, prLogs] = await Promise.all([
    listSessionsByExerciseId(exerciseId, userId),
    listPrLogsByExerciseId(exerciseId, userId)
  ]);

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

  const setsBySession = await listSetsGroupedBySessionIds(
    chronological.map((s) => s.id),
    userId
  );

  const points: ExerciseProgressPoint[] = [];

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

    points.push({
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

  return points;
}
