import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { RepositoryError } from "@/server/errors";
import { listExercises } from "@/server/repositories/exercise-repo";
import { getMonthlyVolumeAndSessions, type MonthlyAggregate } from "@/server/queries/volume-query";
import type { Database, DbRow } from "@/types/database";

type DbClient = SupabaseClient<Database>;

export type LatestPrItem = {
  id: string;
  exerciseId: string;
  exerciseName: string;
  sessionId: string;
  rmValue: number;
  rmUnit: "kg";
  detectedAt: string;
};

export type InactiveExerciseItem = {
  id: string;
  name: string;
  lastSessionDate: string | null;
  daysSinceLastSession: number | null;
};

export type TrainingCalendarRun = {
  runId: string;
  runType: Database["public"]["Enums"]["run_type"];
  distanceM: number;
  durationSec: number;
  avgHr: number | null;
  notes: string | null;
};

export type TrainingCalendarDay = {
  date: string;
  totalVolume: number;
  /** Strength sessions that day */
  sessionCount: number;
  /** Run sessions that day */
  runCount: number;
  /** Total distance from runs that day (meters) */
  runDistanceM: number;
  sessionId: string;
  sessions: Array<{
    sessionId: string;
    exerciseId: string;
    exerciseName: string;
    comment: string | null;
    totalReps: number;
    totalVolume: number;
    sets: Array<{
      reps: number;
      weight: number | null;
      weightUnit: "kg" | "lb";
    }>;
  }>;
  runs: TrainingCalendarRun[];
};

export type ExercisesTrainedSegment = {
  exerciseId: string;
  exerciseName: string;
  sessionCount: number;
  sharePct: number;
};

export type DashboardQueryResult = {
  exercises: DbRow<"exercise">[];
  monthlyVolume: MonthlyAggregate[];
  monthlySessions: Array<{ month: string; sessionCount: number }>;
  totalMonthlyVolume: number;
  sessionsThisMonth: number;
  mostTrainedExercise: { id: string; name: string; sessionCount: number } | null;
  latestPrs: LatestPrItem[];
  inactiveExercises: InactiveExerciseItem[];
  trainingCalendar: TrainingCalendarDay[];
  exercisesTrainedSegments: ExercisesTrainedSegment[];
};

async function getClient(client?: DbClient) {
  return client ?? createSupabaseServerClient();
}

function currentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

function daysSince(isoDate: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const diff = Date.now() - new Date(`${isoDate}T00:00:00.000Z`).getTime();
  return Math.max(0, Math.floor(diff / msPerDay));
}

function emptyCalendarDay(date: string): TrainingCalendarDay {
  return {
    date,
    totalVolume: 0,
    sessionCount: 0,
    runCount: 0,
    runDistanceM: 0,
    sessionId: "",
    sessions: [],
    runs: []
  };
}

export async function getDashboardData(userId: string, client?: DbClient): Promise<DashboardQueryResult> {
  const db = await getClient(client);
  const exercises = await listExercises(userId, db);
  const monthlyVolume = await getMonthlyVolumeAndSessions(db);

  const { data: sessions, error: sessionsError } = await db
    .from("session")
    .select("id,exercise_id,date,comment,created_at")
    .order("date", { ascending: true })
    .order("created_at", { ascending: false });
  if (sessionsError) {
    throw new RepositoryError("Failed to fetch sessions for dashboard.", { cause: sessionsError });
  }

  const { data: prLogs, error: prLogsError } = await db
    .from("pr_log")
    .select("id,exercise_id,session_id,rm_value,detected_at,session(date)")
    .eq("user_id", userId)
    .order("detected_at", { ascending: false })
    .limit(20);
  if (prLogsError) {
    throw new RepositoryError("Failed to fetch PR logs for dashboard.", { cause: prLogsError });
  }

  const exerciseNameById = new Map(exercises.map((exercise) => [exercise.id, exercise.name]));
  const sessionsByExercise = new Map<string, number>();
  const latestSessionDateByExercise = new Map<string, string>();

  const sessionList = sessions ?? [];
  const sessionIds = sessionList.map((session) => session.id);
  const { data: sets, error: setsError } =
    sessionIds.length > 0 ? await db.from("set").select("session_id,reps,weight,weight_unit").in("session_id", sessionIds) : { data: [], error: null };

  if (setsError) {
    throw new RepositoryError("Failed to fetch set data for dashboard calendar.", { cause: setsError });
  }

  const sessionVolumeById = new Map<string, number>();
  const sessionRepsById = new Map<string, number>();
  const sessionSetsById = new Map<
    string,
    Array<{
      reps: number;
      weight: number | null;
      weightUnit: "kg" | "lb";
    }>
  >();
  for (const setEntry of sets ?? []) {
    const currentReps = sessionRepsById.get(setEntry.session_id) ?? 0;
    sessionRepsById.set(setEntry.session_id, currentReps + setEntry.reps);

    const existingSetRows = sessionSetsById.get(setEntry.session_id) ?? [];
    sessionSetsById.set(setEntry.session_id, [
      ...existingSetRows,
      {
        reps: setEntry.reps,
        weight: setEntry.weight,
        weightUnit: setEntry.weight_unit
      }
    ]);

    if (setEntry.weight === null) {
      continue;
    }

    const normalizedWeight = setEntry.weight_unit === "lb" ? setEntry.weight * 0.45359237 : setEntry.weight;
    const current = sessionVolumeById.get(setEntry.session_id) ?? 0;
    sessionVolumeById.set(setEntry.session_id, current + normalizedWeight * setEntry.reps);
  }

  const { data: runs, error: runsError } = await db
    .from("run_session")
    .select("id,date,run_type,distance_m,duration_sec,avg_hr,notes,created_at")
    .eq("user_id", userId)
    .order("date", { ascending: true })
    .order("created_at", { ascending: false });
  // Table may be missing before migration 0012 — keep strength calendar working.
  const runList = runsError ? [] : (runs ?? []);

  const calendarByDate = new Map<string, TrainingCalendarDay>();
  const linkedSessionCreatedAtByDate = new Map<string, string>();

  function toCalendarSessionDetails(session: (typeof sessionList)[number]) {
    return {
      sessionId: session.id,
      exerciseId: session.exercise_id,
      exerciseName: exerciseNameById.get(session.exercise_id) ?? "Unknown exercise",
      comment: session.comment,
      totalReps: sessionRepsById.get(session.id) ?? 0,
      totalVolume: sessionVolumeById.get(session.id) ?? 0,
      sets: sessionSetsById.get(session.id) ?? []
    };
  }

  for (const session of sessionList) {
    sessionsByExercise.set(session.exercise_id, (sessionsByExercise.get(session.exercise_id) ?? 0) + 1);

    const previous = latestSessionDateByExercise.get(session.exercise_id);
    if (!previous || session.date > previous) {
      latestSessionDateByExercise.set(session.exercise_id, session.date);
    }

    const sessionVolume = sessionVolumeById.get(session.id) ?? 0;
    const existingCalendarEntry = calendarByDate.get(session.date) ?? emptyCalendarDay(session.date);
    const linkedSessionCreatedAt = linkedSessionCreatedAtByDate.get(session.date) ?? "";
    const useCurrentSessionAsLink = session.created_at > linkedSessionCreatedAt;

    calendarByDate.set(session.date, {
      ...existingCalendarEntry,
      totalVolume: existingCalendarEntry.totalVolume + sessionVolume,
      sessionCount: existingCalendarEntry.sessionCount + 1,
      sessionId: useCurrentSessionAsLink || !existingCalendarEntry.sessionId ? session.id : existingCalendarEntry.sessionId,
      sessions: [...existingCalendarEntry.sessions, toCalendarSessionDetails(session)]
    });
    if (useCurrentSessionAsLink || !linkedSessionCreatedAt) {
      linkedSessionCreatedAtByDate.set(session.date, session.created_at);
    }
  }

  for (const run of runList) {
    const existing = calendarByDate.get(run.date) ?? emptyCalendarDay(run.date);
    calendarByDate.set(run.date, {
      ...existing,
      runCount: existing.runCount + 1,
      runDistanceM: existing.runDistanceM + run.distance_m,
      runs: [
        ...existing.runs,
        {
          runId: run.id,
          runType: run.run_type,
          distanceM: run.distance_m,
          durationSec: run.duration_sec,
          avgHr: run.avg_hr,
          notes: run.notes
        }
      ]
    });
  }

  const sortedMostTrained = Array.from(sessionsByExercise.entries()).sort((a, b) => b[1] - a[1]);
  const top = sortedMostTrained[0];
  const mostTrainedExercise =
    top === undefined
      ? null
      : {
          id: top[0],
          name: exerciseNameById.get(top[0]) ?? "Unknown exercise",
          sessionCount: top[1]
        };

  type PrLogWithSession = (typeof prLogs)[number];
  const latestPrs: LatestPrItem[] = (prLogs ?? [])
    .map((pr: PrLogWithSession) => {
      const sessionDate = (pr.session as { date?: string } | null)?.date ?? pr.detected_at?.slice(0, 10);
      return {
        id: pr.id,
        exerciseId: pr.exercise_id,
        exerciseName: exerciseNameById.get(pr.exercise_id) ?? "Unknown exercise",
        sessionId: pr.session_id,
        rmValue: pr.rm_value,
        rmUnit: "kg" as const,
        detectedAt: sessionDate
      };
    })
    .sort((a, b) => b.detectedAt.localeCompare(a.detectedAt))
    .slice(0, 5);

  const inactiveExercises = exercises
    .map((exercise) => {
      const lastSessionDate = latestSessionDateByExercise.get(exercise.id) ?? null;
      const days = lastSessionDate ? daysSince(lastSessionDate) : null;

      return {
        id: exercise.id,
        name: exercise.name,
        lastSessionDate,
        daysSinceLastSession: days
      };
    })
    .filter((exercise) => exercise.daysSinceLastSession === null || exercise.daysSinceLastSession >= 14)
    .sort((a, b) => (b.daysSinceLastSession ?? Number.MAX_SAFE_INTEGER) - (a.daysSinceLastSession ?? Number.MAX_SAFE_INTEGER))
    .slice(0, 5);

  const thisMonth = currentMonthKey();
  const totalMonthlyVolume = monthlyVolume.find((row) => row.month === thisMonth)?.totalVolume ?? 0;
  const sessionsThisMonth = monthlyVolume.find((row) => row.month === thisMonth)?.sessionCount ?? 0;
  const trainingCalendar = Array.from(calendarByDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  const totalSessions = sessionList.length;
  const exercisesTrainedSegments = sortedMostTrained.map(([exerciseId, sessionCount]) => ({
    exerciseId,
    exerciseName: exerciseNameById.get(exerciseId) ?? "Unknown exercise",
    sessionCount,
    sharePct: totalSessions === 0 ? 0 : (sessionCount / totalSessions) * 100
  }));
  return {
    exercises,
    monthlyVolume,
    monthlySessions: monthlyVolume.map((row) => ({ month: row.month, sessionCount: row.sessionCount })),
    totalMonthlyVolume,
    sessionsThisMonth,
    mostTrainedExercise,
    latestPrs,
    inactiveExercises,
    trainingCalendar,
    exercisesTrainedSegments
  };
}
