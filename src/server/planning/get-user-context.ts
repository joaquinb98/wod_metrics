import { listExercises } from "@/server/repositories/exercise-repo";
import { getMaxRmValueForExercise } from "@/server/repositories/pr-log-repo";
import { listSetsGroupedBySessionIds } from "@/server/repositories/set-repo";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { calculateSessionMetrics } from "@/lib/metrics/session-metrics";

function kgToLb(valueKg: number): number {
  return Math.round(valueKg * 2.2046226218 * 10) / 10;
}

function formatSet(weight: number | null, weightUnit: "kg" | "lb", reps: number): string {
  if (weight == null) {
    return `${reps} reps (bodyweight)`;
  }
  return `${reps} reps @ ${weight} ${weightUnit}`;
}

export type ExerciseContext = {
  id: string;
  name: string;
  category: string;
  bestOneRmKg: number | null;
  lastSessionDate: string | null;
  recentSessionSummaries: string[];
};

export type UserPlanningContext = {
  exercises: ExerciseContext[];
  recentSessionsSummary: string;
};

const RECENT_SESSIONS_LIMIT = 25;
const RECENT_EXERCISE_SESSIONS_PER_EXERCISE = 2;

export async function getUserPlanningContext(userId: string): Promise<UserPlanningContext> {
  const db = await createSupabaseServerClient();
  const exercises = await listExercises(userId);
  const { data: recentSessions } = await db
    .from("session")
    .select("id, date, comment, exercise_id, exercise(name)")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .limit(RECENT_SESSIONS_LIMIT);

  const sessionIds = (recentSessions ?? []).map((session) => session.id).filter(Boolean);
  const setsBySessionId = await listSetsGroupedBySessionIds(sessionIds, userId, db);

  const sessionsByExerciseId = new Map<
    string,
    {
      id: string;
      date: string;
    }[]
  >();

  for (const session of recentSessions ?? []) {
    const list = sessionsByExerciseId.get(session.exercise_id) ?? [];
    list.push({
      id: session.id,
      date: session.date
    });
    sessionsByExerciseId.set(session.exercise_id, list);
  }

  const exerciseContexts: ExerciseContext[] = await Promise.all(
    exercises.map(async (ex) => {
      const bestOneRmKg = await getMaxRmValueForExercise(ex.id, userId);
      const relatedSessions = (sessionsByExerciseId.get(ex.id) ?? []).slice(0, RECENT_EXERCISE_SESSIONS_PER_EXERCISE);
      const lastSessionDate = relatedSessions[0]?.date ?? null;

      const recentSessionSummaries = relatedSessions.map((session) => {
        const sets = setsBySessionId.get(session.id) ?? [];
        const metrics = calculateSessionMetrics(
          sets.map((set) => ({
            reps: set.reps,
            weight: set.weight,
            weightUnit: set.weight_unit
          }))
        );
        const setSummary = sets.map((set) => formatSet(set.weight, set.weight_unit, set.reps)).join(", ");
        const totalVolumeLabel =
          metrics.totalVolume > 0 ? `${Math.round(metrics.totalVolume * 10) / 10} kg / ${kgToLb(metrics.totalVolume)} lb` : "0";
        return `${session.date}: ${setSummary || "no sets"} (total reps: ${metrics.totalReps}, total volume: ${totalVolumeLabel})`;
      });

      return {
        id: ex.id,
        name: ex.name,
        category: ex.category,
        bestOneRmKg,
        lastSessionDate,
        recentSessionSummaries
      };
    })
  );

  const sessionLines = (recentSessions ?? []).map((s) => {
    const exName = Array.isArray(s.exercise) ? s.exercise[0]?.name : (s.exercise as { name?: string } | null)?.name;
    return `- ${s.date}: ${exName ?? "unknown exercise"}`;
  });

  const recentSessionsSummary =
    sessionLines.length > 0
      ? `Last ${sessionLines.length} sessions:\n${sessionLines.join("\n")}`
      : "No sessions logged yet.";

  return { exercises: exerciseContexts, recentSessionsSummary };
}

export function buildContextPrompt(ctx: UserPlanningContext): string {
  const today = new Date().toISOString().split("T")[0];
  const lines: string[] = [`Today's date: ${today}`, ""];

  lines.push("## User's exercise catalog with best 1RMs:");
  for (const ex of ctx.exercises) {
    const orm =
      ex.bestOneRmKg != null ? `best 1RM: ${ex.bestOneRmKg} kg / ${kgToLb(ex.bestOneRmKg)} lb` : "no 1RM logged";
    const last = ex.lastSessionDate ? `last trained: ${ex.lastSessionDate}` : "never trained";
    lines.push(`- ${ex.name} (${ex.category}) — ${orm}, ${last}`);
    if (ex.recentSessionSummaries.length > 0) {
      lines.push(`  recent sessions:`);
      for (const summary of ex.recentSessionSummaries) {
        lines.push(`  - ${summary}`);
      }
    }
  }

  lines.push("");
  lines.push(`## ${ctx.recentSessionsSummary}`);

  return lines.join("\n");
}
