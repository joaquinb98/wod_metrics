import { buildContextPrompt, getUserPlanningContext } from "@/server/planning/get-user-context";
import type { DashboardQueryResult } from "@/server/queries/dashboard-query";
import { listRunSessions, listRunsInDateRange } from "@/server/repositories/run-repo";
import {
  buildRecentRunLines,
  buildRunningMonthRollup,
  formatRunningPromptBlock
} from "@/server/insights/running-summary";
import type { StrengthHighlights, UserTrainingSummary } from "@/server/insights/types";

function startOfMonthIso(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function todayIso(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

function buildStrengthHighlights(data: DashboardQueryResult | null): StrengthHighlights | null {
  if (!data) return null;
  return {
    sessionsThisMonth: data.sessionsThisMonth,
    totalMonthlyVolumeKg: data.totalMonthlyVolume,
    mostTrainedExercise: data.mostTrainedExercise,
    latestPrs: data.latestPrs.slice(0, 5).map((pr) => ({
      exerciseName: pr.exerciseName,
      rmValueKg: pr.rmValue,
      detectedAt: pr.detectedAt
    })),
    inactiveExercises: data.inactiveExercises.slice(0, 6).map((ex) => ({
      id: ex.id,
      name: ex.name,
      daysSinceLastSession: ex.daysSinceLastSession
    }))
  };
}

function formatStrengthHighlightsBlock(highlights: StrengthHighlights | null): string {
  if (!highlights) {
    return "## Dashboard strength highlights\nUnavailable.";
  }

  const lines: string[] = ["## Dashboard strength highlights"];
  lines.push(
    `This month: ${highlights.sessionsThisMonth} sessions, ${Math.round(highlights.totalMonthlyVolumeKg)} kg total volume.`
  );

  if (highlights.mostTrainedExercise) {
    lines.push(
      `Most trained: ${highlights.mostTrainedExercise.name} (${highlights.mostTrainedExercise.sessionCount} sessions).`
    );
  }

  if (highlights.latestPrs.length > 0) {
    lines.push("Recent PRs:");
    for (const pr of highlights.latestPrs) {
      lines.push(`- ${pr.exerciseName}: ${pr.rmValueKg} kg (${pr.detectedAt.slice(0, 10)})`);
    }
  }

  if (highlights.inactiveExercises.length > 0) {
    lines.push("Inactive lifts (≥14 days):");
    for (const ex of highlights.inactiveExercises) {
      const days = ex.daysSinceLastSession != null ? `${ex.daysSinceLastSession}d` : "unknown";
      lines.push(`- ${ex.name} (${days}) [id=${ex.id}]`);
    }
  }

  return lines.join("\n");
}

export async function buildUserTrainingSummary(
  userId: string,
  dashboardData: DashboardQueryResult | null = null
): Promise<UserTrainingSummary> {
  const today = todayIso();
  const monthStart = startOfMonthIso();

  const planningCtx = await getUserPlanningContext(userId);
  const strengthPrompt = buildContextPrompt(planningCtx);
  const strengthHighlights = buildStrengthHighlights(dashboardData);

  let runningMonth = null;
  let recentRuns: UserTrainingSummary["recentRuns"] = [];

  try {
    const [runsThisMonth, recentRunRows] = await Promise.all([
      listRunsInDateRange(userId, monthStart, today),
      listRunSessions(userId, 5)
    ]);
    runningMonth = buildRunningMonthRollup(runsThisMonth, monthStart, today);
    recentRuns = buildRecentRunLines(recentRunRows, 5);
  } catch {
    // Running tables may not be migrated yet.
  }

  const promptText = [
    strengthPrompt,
    "",
    formatStrengthHighlightsBlock(strengthHighlights),
    "",
    formatRunningPromptBlock(runningMonth, recentRuns)
  ].join("\n");

  return {
    today,
    strengthPrompt,
    strengthHighlights,
    runningMonth,
    recentRuns,
    promptText
  };
}
