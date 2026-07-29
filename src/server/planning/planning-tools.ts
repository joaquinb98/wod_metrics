import { calculateSessionMetrics } from "@/lib/metrics/session-metrics";
import { listExercises } from "@/server/repositories/exercise-repo";
import { getMaxRmValueForExercise, listPrLogsByExerciseId } from "@/server/repositories/pr-log-repo";
import { listSetsGroupedBySessionIds } from "@/server/repositories/set-repo";
import { listRecentSessions, listSessionsByExerciseIds } from "@/server/repositories/session-repo";
import type { DbRow } from "@/types/database";
import type { PlanningToolCall, PlanningToolName } from "@/server/planning/planning-tool-schemas";

type ExerciseRow = DbRow<"exercise">;
type SessionRow = DbRow<"session">;
type SetRow = DbRow<"set">;

export type PlanningToolResult = {
  tool: PlanningToolName;
  ok: boolean;
  summary: string;
};

function kgToLb(valueKg: number): number {
  return Math.round(valueKg * 2.2046226218 * 10) / 10;
}

function normalizeExerciseName(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .replace(/[_-]/g, " ")
    .replace(/\b(pull|push|sit|toes|muscle|chin)\s+ups\b/g, "$1 up")
    .replace(/\b(clean and jerk)\b/g, "clean jerk")
    .replace(/\bstrict\b/g, "")
    .replace(/\bbarbell\b/g, "")
    .replace(/\bdumbbell\b/g, "db")
    .replace(/\bkettlebell\b/g, "kb")
    .replace(/\s+/g, " ")
    .trim();
}

function buildExerciseAliases(name: string): string[] {
  const normalized = normalizeExerciseName(name);
  const aliases = new Set<string>([normalized]);

  if (normalized.endsWith(" up")) {
    aliases.add(`${normalized}s`);
  }
  if (normalized.endsWith("ups")) {
    aliases.add(normalized.replace(/ups$/, "up"));
  }
  aliases.add(normalized.replace(/\bdb\b/g, "dumbbell"));
  aliases.add(normalized.replace(/\bkb\b/g, "kettlebell"));

  return [...aliases].filter(Boolean);
}

function chooseBestExerciseMatch(query: string, exercises: ExerciseRow[]): ExerciseRow | null {
  const normalizedQuery = normalizeExerciseName(query);
  if (!normalizedQuery) {
    return null;
  }

  const ranked = exercises
    .map((exercise) => {
      const aliases = buildExerciseAliases(exercise.name);
      let score = 0;
      for (const alias of aliases) {
        if (alias === normalizedQuery) score = Math.max(score, 100);
        else if (alias.includes(normalizedQuery) || normalizedQuery.includes(alias)) score = Math.max(score, 70);

        const aliasTokens = new Set(alias.split(" "));
        const queryTokens = normalizedQuery.split(" ");
        const overlap = queryTokens.filter((token) => aliasTokens.has(token)).length;
        if (overlap > 0) {
          score = Math.max(score, overlap * 20);
        }
      }

      return { exercise, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.exercise.name.localeCompare(b.exercise.name));

  return ranked[0]?.exercise ?? null;
}

function formatSet(set: SetRow): string {
  if (set.weight == null) {
    return `${set.reps} reps (bodyweight)`;
  }
  return `${set.reps} reps @ ${set.weight} ${set.weight_unit}`;
}

function summarizeSession(session: SessionRow, sets: SetRow[], exerciseName: string): string {
  const metrics = calculateSessionMetrics(
    sets.map((set) => ({
      reps: set.reps,
      weight: set.weight,
      weightUnit: set.weight_unit
    }))
  );
  const setSummary = sets.length > 0 ? sets.map(formatSet).join(", ") : "no sets logged";
  const volumeSummary =
    metrics.totalVolume > 0 ? `${Math.round(metrics.totalVolume * 10) / 10} kg / ${kgToLb(metrics.totalVolume)} lb` : "0";
  const dailyMaxSummary =
    metrics.dailyMax1Rm != null
      ? `${Math.round(metrics.dailyMax1Rm * 10) / 10} kg / ${kgToLb(metrics.dailyMax1Rm)} lb`
      : "n/a";

  return [
    `Exercise: ${exerciseName}`,
    `Date: ${session.date}`,
    session.comment ? `Comment: ${session.comment}` : null,
    `Sets: ${setSummary}`,
    `Total reps: ${metrics.totalReps}`,
    `Total volume: ${volumeSummary}`,
    `Daily max 1RM: ${dailyMaxSummary}`
  ]
    .filter(Boolean)
    .join("\n");
}

async function getExerciseCatalog(userId: string) {
  const exercises = await listExercises(userId);
  return new Map(exercises.map((exercise) => [exercise.id, exercise]));
}

async function resolveExerciseQuery(userId: string, query: string) {
  const exercises = await listExercises(userId);
  const exercise = chooseBestExerciseMatch(query, exercises);
  return { exercise, exercises };
}

async function getSessionsForExercises(userId: string, exerciseIds: string[], limit?: number) {
  const sessions = await listSessionsByExerciseIds(exerciseIds, userId);
  const trimmedSessions = typeof limit === "number" ? sessions.slice(0, limit) : sessions;
  const setMap = await listSetsGroupedBySessionIds(
    trimmedSessions.map((session) => session.id),
    userId
  );
  return { sessions: trimmedSessions, setMap };
}

async function runGetExerciseByNameOrAlias(userId: string, query: string): Promise<PlanningToolResult> {
  const { exercise } = await resolveExerciseQuery(userId, query);
  if (!exercise) {
    return {
      tool: "getExerciseByNameOrAlias",
      ok: false,
      summary: `No matching exercise found for "${query}".`
    };
  }

  const bestOneRmKg = await getMaxRmValueForExercise(exercise.id, userId);
  return {
    tool: "getExerciseByNameOrAlias",
    ok: true,
    summary: `Matched "${query}" to "${exercise.name}" (${exercise.category}). Best 1RM: ${
      bestOneRmKg != null ? `${bestOneRmKg} kg / ${kgToLb(bestOneRmKg)} lb` : "none logged"
    }.`
  };
}

async function runGetLastSessionForExercise(userId: string, query: string): Promise<PlanningToolResult> {
  const { exercise } = await resolveExerciseQuery(userId, query);
  if (!exercise) {
    return {
      tool: "getLastSessionForExercise",
      ok: false,
      summary: `No matching exercise found for "${query}".`
    };
  }

  const { sessions, setMap } = await getSessionsForExercises(userId, [exercise.id], 1);
  const lastSession = sessions[0];
  if (!lastSession) {
    return {
      tool: "getLastSessionForExercise",
      ok: false,
      summary: `No sessions found yet for "${exercise.name}".`
    };
  }

  return {
    tool: "getLastSessionForExercise",
    ok: true,
    summary: summarizeSession(lastSession, setMap.get(lastSession.id) ?? [], exercise.name)
  };
}

async function runGetRecentSessionsForExercise(userId: string, query: string, limit: number): Promise<PlanningToolResult> {
  const { exercise } = await resolveExerciseQuery(userId, query);
  if (!exercise) {
    return {
      tool: "getRecentSessionsForExercise",
      ok: false,
      summary: `No matching exercise found for "${query}".`
    };
  }

  const { sessions, setMap } = await getSessionsForExercises(userId, [exercise.id], Math.max(1, Math.min(limit, 5)));
  if (sessions.length === 0) {
    return {
      tool: "getRecentSessionsForExercise",
      ok: false,
      summary: `No sessions found yet for "${exercise.name}".`
    };
  }

  return {
    tool: "getRecentSessionsForExercise",
    ok: true,
    summary: sessions.map((session) => summarizeSession(session, setMap.get(session.id) ?? [], exercise.name)).join("\n\n---\n\n")
  };
}

async function runGetExerciseTrendSummary(userId: string, query: string): Promise<PlanningToolResult> {
  const { exercise } = await resolveExerciseQuery(userId, query);
  if (!exercise) {
    return {
      tool: "getExerciseTrendSummary",
      ok: false,
      summary: `No matching exercise found for "${query}".`
    };
  }

  const { sessions } = await getSessionsForExercises(userId, [exercise.id], 6);
  const prLogs = await listPrLogsByExerciseId(exercise.id, userId);
  const bestOneRmKg = await getMaxRmValueForExercise(exercise.id, userId);

  const recentDates = sessions.slice(0, 6).map((session) => session.date).join(", ") || "none";
  const latestPr = prLogs.at(-1);

  return {
    tool: "getExerciseTrendSummary",
    ok: true,
    summary: [
      `Exercise: ${exercise.name}`,
      `Category: ${exercise.category}`,
      `Sessions logged: ${sessions.length}`,
      `Recent session dates: ${recentDates}`,
      `Best 1RM: ${bestOneRmKg != null ? `${bestOneRmKg} kg / ${kgToLb(bestOneRmKg)} lb` : "none logged"}`,
      `Latest PR event: ${
        latestPr ? `${latestPr.detected_at} at ${latestPr.rm_value} kg / ${kgToLb(latestPr.rm_value)} lb` : "none"
      }`
    ].join("\n")
  };
}

async function runGetRecentTrainingSummary(userId: string, limit: number): Promise<PlanningToolResult> {
  const exerciseMap = await getExerciseCatalog(userId);
  const sessions = await listRecentSessions(userId, Math.max(1, Math.min(limit, 10)));
  const setMap = await listSetsGroupedBySessionIds(
    sessions.map((session) => session.id),
    userId
  );

  if (sessions.length === 0) {
    return {
      tool: "getRecentTrainingSummary",
      ok: false,
      summary: "No sessions logged yet."
    };
  }

  return {
    tool: "getRecentTrainingSummary",
    ok: true,
    summary: sessions
      .map((session) =>
        summarizeSession(session, setMap.get(session.id) ?? [], exerciseMap.get(session.exercise_id)?.name ?? "Unknown exercise")
      )
      .join("\n\n---\n\n")
  };
}

async function runSearchSessionsByTextOrDate(userId: string, query: string): Promise<PlanningToolResult> {
  const normalizedQuery = query.trim().toLowerCase();
  const sessions = await listRecentSessions(userId, 30);
  const exerciseMap = await getExerciseCatalog(userId);
  const matches = sessions.filter((session) => {
    const exerciseName = exerciseMap.get(session.exercise_id)?.name ?? "";
    return (
      session.date.includes(normalizedQuery) ||
      (session.comment ?? "").toLowerCase().includes(normalizedQuery) ||
      normalizeExerciseName(exerciseName).includes(normalizeExerciseName(normalizedQuery))
    );
  });

  if (matches.length === 0) {
    return {
      tool: "searchSessionsByTextOrDate",
      ok: false,
      summary: `No recent sessions matched "${query}".`
    };
  }

  const setMap = await listSetsGroupedBySessionIds(
    matches.map((session) => session.id),
    userId
  );

  return {
    tool: "searchSessionsByTextOrDate",
    ok: true,
    summary: matches
      .slice(0, 5)
      .map((session) =>
        summarizeSession(session, setMap.get(session.id) ?? [], exerciseMap.get(session.exercise_id)?.name ?? "Unknown exercise")
      )
      .join("\n\n---\n\n")
  };
}

export async function executePlanningToolCall(userId: string, call: PlanningToolCall): Promise<PlanningToolResult> {
  const query = typeof call.args.query === "string" ? call.args.query : "";
  const limit = typeof call.args.limit === "number" ? call.args.limit : Number(call.args.limit ?? 3);

  switch (call.tool) {
    case "getExerciseByNameOrAlias":
      return runGetExerciseByNameOrAlias(userId, query);
    case "getLastSessionForExercise":
      return runGetLastSessionForExercise(userId, query);
    case "getRecentSessionsForExercise":
      return runGetRecentSessionsForExercise(userId, query, limit);
    case "getExerciseTrendSummary":
      return runGetExerciseTrendSummary(userId, query);
    case "getRecentTrainingSummary":
      return runGetRecentTrainingSummary(userId, limit);
    case "searchSessionsByTextOrDate":
      return runSearchSessionsByTextOrDate(userId, query);
  }
}

export async function executePlanningToolCalls(userId: string, calls: PlanningToolCall[]): Promise<PlanningToolResult[]> {
  const results: PlanningToolResult[] = [];

  for (const call of calls) {
    results.push(await executePlanningToolCall(userId, call));
  }

  return results;
}

export { chooseBestExerciseMatch, normalizeExerciseName };
