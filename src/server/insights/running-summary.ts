import {
  RUN_TYPE_LABELS,
  formatDuration,
  formatPace,
  metersToKm,
  paceSecPerKm
} from "@/lib/metrics/run-format";
import type { DbRow, RunType } from "@/types/database";
import type { RunningMonthRollup, RunningRecentLine } from "@/server/insights/types";

type RunRow = Pick<
  DbRow<"run_session">,
  "id" | "date" | "run_type" | "distance_m" | "duration_sec" | "avg_hr" | "notes"
>;

export function buildRunningMonthRollup(
  runs: RunRow[],
  from: string,
  to: string
): RunningMonthRollup {
  const byType = { outdoor: 0, indoor: 0, intervals: 0 };
  let totalDistanceM = 0;
  let totalDurationSec = 0;

  for (const run of runs) {
    totalDistanceM += run.distance_m;
    totalDurationSec += run.duration_sec;
    const key = run.run_type as RunType;
    if (key in byType) {
      byType[key] += 1;
    }
  }

  const avgPaceSecPerKm = paceSecPerKm(totalDurationSec, totalDistanceM);

  return {
    from,
    to,
    runCount: runs.length,
    totalDistanceKm: metersToKm(totalDistanceM),
    totalDurationSec,
    avgPaceSecPerKm,
    avgPaceLabel: formatPace(avgPaceSecPerKm),
    byType
  };
}

export function buildRecentRunLines(runs: RunRow[], limit = 5): RunningRecentLine[] {
  return runs.slice(0, limit).map((run) => {
    const pace = paceSecPerKm(run.duration_sec, run.distance_m);
    const notes = run.notes?.trim() ? run.notes.trim().slice(0, 160) : null;
    return {
      id: run.id,
      date: run.date,
      typeLabel: RUN_TYPE_LABELS[run.run_type as RunType] ?? run.run_type,
      distanceKm: metersToKm(run.distance_m),
      durationLabel: formatDuration(run.duration_sec),
      paceLabel: formatPace(pace),
      avgHr: run.avg_hr,
      notes
    };
  });
}

export function formatRunningPromptBlock(
  month: RunningMonthRollup | null,
  recent: RunningRecentLine[]
): string {
  const lines: string[] = ["## Running"];

  if (!month || month.runCount === 0) {
    lines.push("No runs logged in the current month.");
  } else {
    lines.push(
      `This month (${month.from} → ${month.to}): ${month.runCount} run${month.runCount === 1 ? "" : "s"}, ${month.totalDistanceKm} km, total time ${formatDuration(month.totalDurationSec)}, avg pace ${month.avgPaceLabel}.`
    );
    lines.push(
      `By type: outdoor ${month.byType.outdoor}, indoor ${month.byType.indoor}, intervals ${month.byType.intervals}.`
    );
  }

  if (recent.length > 0) {
    lines.push("Recent runs:");
    for (const run of recent) {
      const hr = run.avgHr != null ? `, avg HR ${run.avgHr}` : "";
      const notes = run.notes ? `, notes: ${run.notes}` : "";
      lines.push(
        `- ${run.date} ${run.typeLabel}: ${run.distanceKm} km in ${run.durationLabel} @ ${run.paceLabel}${hr}${notes}`
      );
    }
  }

  return lines.join("\n");
}
