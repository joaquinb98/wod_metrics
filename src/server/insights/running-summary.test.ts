import { describe, expect, it } from "vitest";
import {
  buildRecentRunLines,
  buildRunningMonthRollup,
  formatRunningPromptBlock
} from "@/server/insights/running-summary";

const sampleRuns = [
  {
    id: "r1",
    date: "2026-03-02",
    run_type: "outdoor" as const,
    distance_m: 8240,
    duration_sec: 42 * 60 + 18,
    avg_hr: 152,
    notes: "Easy aerobic"
  },
  {
    id: "r2",
    date: "2026-03-01",
    run_type: "intervals" as const,
    distance_m: 5000,
    duration_sec: 28 * 60,
    avg_hr: null,
    notes: null
  }
];

describe("running-summary", () => {
  it("builds month rollup totals and pace", () => {
    const rollup = buildRunningMonthRollup(sampleRuns, "2026-03-01", "2026-03-04");
    expect(rollup.runCount).toBe(2);
    expect(rollup.totalDistanceKm).toBe(13.24);
    expect(rollup.byType.outdoor).toBe(1);
    expect(rollup.byType.intervals).toBe(1);
    expect(rollup.avgPaceLabel).toMatch(/\/km$/);
  });

  it("formats recent run lines for the LLM", () => {
    const lines = buildRecentRunLines(sampleRuns, 1);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      id: "r1",
      distanceKm: 8.24,
      paceLabel: "5:08 /km",
      notes: "Easy aerobic"
    });
  });

  it("formats a prompt block with empty and populated states", () => {
    const empty = formatRunningPromptBlock(null, []);
    expect(empty).toContain("No runs logged");

    const filled = formatRunningPromptBlock(
      buildRunningMonthRollup(sampleRuns, "2026-03-01", "2026-03-04"),
      buildRecentRunLines(sampleRuns)
    );
    expect(filled).toContain("13.24 km");
    expect(filled).toContain("Outdoor run");
  });
});
