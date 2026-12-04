import { describe, expect, it } from "vitest";
import {
  confirmPlanningLogSchema,
  extractLoadFromMessage,
  llmLogParseSchema,
  looksLikeLogIntent,
  normalizeParsedLog
} from "@/server/planning/plan-log-parse";
import type { DbRow } from "@/types/database";

const BENCH_ID = "11111111-1111-4111-8111-111111111111";
const SQUAT_ID = "22222222-2222-4222-8222-222222222222";

const exercises = [
  {
    id: BENCH_ID,
    name: "Bench Press",
    category: "weightlifting",
    user_id: "u1",
    created_at: "2026-01-01T00:00:00Z"
  },
  {
    id: SQUAT_ID,
    name: "Back Squat",
    category: "weightlifting",
    user_id: "u1",
    created_at: "2026-01-01T00:00:00Z"
  }
] as DbRow<"exercise">[];

describe("looksLikeLogIntent", () => {
  it("detects gym and run logging phrases", () => {
    expect(looksLikeLogIntent("Today I did 2 rounds of 10 reps with 10 kg on bench press")).toBe(true);
    expect(looksLikeLogIntent("Hoy he corrido 8.2 km en 42:18")).toBe(true);
    expect(looksLikeLogIntent("log 5x5 @ 100kg squat")).toBe(true);
  });

  it("ignores advice / WOD requests", () => {
    expect(looksLikeLogIntent("Generate a strength WOD for today")).toBe(false);
    expect(looksLikeLogIntent("give me my last pull ups session")).toBe(false);
    expect(looksLikeLogIntent("How can I improve my Clean and Jerk?")).toBe(false);
  });
});

describe("normalizeParsedLog", () => {
  it("expands rounds into multiple strength sets and matches bench press", () => {
    const raw = llmLogParseSchema.parse({
      kind: "strength",
      date: "2026-12-04",
      exerciseQuery: "bench press",
      sets: [{ reps: 10, weight: 10, weightUnit: "kg", rounds: 2 }],
      comment: null
    });

    const log = normalizeParsedLog(raw, exercises, "2026-12-04");
    expect(log).toEqual({
      kind: "strength",
      date: "2026-12-04",
      exerciseId: BENCH_ID,
      exerciseName: "Bench Press",
      matchConfidence: "high",
      sets: [
        { reps: 10, weight: 10, weightUnit: "kg" },
        { reps: 10, weight: 10, weightUnit: "kg" }
      ],
      comment: null
    });
  });

  it("normalizes a run from km + durationText", () => {
    const raw = llmLogParseSchema.parse({
      kind: "run",
      date: null,
      runType: "outdoor",
      distanceKm: 8.24,
      durationText: "42:18",
      avgHr: 152,
      maxHr: null,
      notes: "easy"
    });

    const log = normalizeParsedLog(raw, exercises, "2026-12-04");
    expect(log).toMatchObject({
      kind: "run",
      date: "2026-12-04",
      runType: "outdoor",
      distanceM: 8240,
      durationSec: 42 * 60 + 18,
      avgHr: 152,
      notes: "easy"
    });
  });

  it("accepts null strength fields on a run and derives duration from pace", () => {
    const parsed = llmLogParseSchema.parse({
      kind: "run",
      date: null,
      exerciseQuery: null,
      sets: null,
      comment: null,
      runType: "outdoor",
      distanceKm: 10,
      distanceM: null,
      durationSec: null,
      durationText: null,
      paceText: "5:30",
      avgHr: null,
      maxHr: null,
      notes: null,
      rationale: "User logged a 10k at 5:30/km"
    });

    const log = normalizeParsedLog(parsed, exercises, "2026-12-04");
    expect(log).toMatchObject({
      kind: "run",
      date: "2026-12-04",
      distanceM: 10000,
      durationSec: 10 * (5 * 60 + 30)
    });
    expect(log?.kind === "run" && log.splits).toHaveLength(10);
  });

  it("expands splitGroups into per-km splits with different paces", () => {
    const parsed = llmLogParseSchema.parse({
      kind: "run",
      date: null,
      exerciseQuery: null,
      sets: null,
      splitGroups: [
        { kmCount: 3, paceText: "5:50" },
        { kmCount: 2, paceText: "6:50" }
      ],
      runType: null,
      distanceKm: null,
      durationText: null,
      paceText: null
    });

    const log = normalizeParsedLog(parsed, exercises, "2026-12-04");
    expect(log?.kind).toBe("run");
    if (log?.kind !== "run") return;

    expect(log.distanceM).toBe(5000);
    expect(log.durationSec).toBe(3 * (5 * 60 + 50) + 2 * (6 * 60 + 50));
    expect(log.splits).toHaveLength(5);
    expect(log.splits.slice(0, 3).every((s) => s.durationSec === 5 * 60 + 50)).toBe(true);
    expect(log.splits.slice(3).every((s) => s.durationSec === 6 * 60 + 50)).toBe(true);
    expect(log.runType).toBe("intervals");
  });

  it("detects interval-style Spanish logging phrases", () => {
    expect(looksLikeLogIntent("Los 3 primeros km a 5:50 y los 2 últimos a 6:50")).toBe(true);
  });

  it("recovers kg from Spanish message when model omits weight", () => {
    expect(extractLoadFromMessage("he hecho 3 series de 10 reps con 60 kg en press de banca")).toEqual({
      weight: 60,
      weightUnit: "kg"
    });

    const parsed = llmLogParseSchema.parse({
      kind: "strength",
      date: "2026-12-04",
      exerciseQuery: "bench press",
      sets: [{ reps: 10, weight: null, weightUnit: "kg", rounds: 3 }],
      comment: null
    });

    const log = normalizeParsedLog(
      parsed,
      exercises,
      "2026-12-04",
      "he hecho 3 series de 10 reps con 60 kg en press de banca"
    );
    expect(log?.kind).toBe("strength");
    if (log?.kind !== "strength") return;
    expect(log.sets).toHaveLength(3);
    expect(log.sets.every((s) => s.weight === 60 && s.weightUnit === "kg")).toBe(true);
  });

  it("returns null for kind none or incomplete run", () => {
    expect(normalizeParsedLog(llmLogParseSchema.parse({ kind: "none" }), exercises)).toBeNull();
    expect(
      normalizeParsedLog(
        llmLogParseSchema.parse({ kind: "run", distanceKm: 5, durationText: "bad" }),
        exercises,
        "2026-12-04"
      )
    ).toBeNull();
  });
});

describe("confirmPlanningLogSchema", () => {
  it("accepts a valid proposed strength log", () => {
    const parsed = confirmPlanningLogSchema.parse({
      log: {
        kind: "strength",
        date: "2026-12-04",
        exerciseId: BENCH_ID,
        exerciseName: "Bench Press",
        matchConfidence: "high",
        sets: [{ reps: 10, weight: 10, weightUnit: "kg" }],
        comment: null
      }
    });
    expect(parsed.log.kind).toBe("strength");
  });

  it("rejects invalid confirm payloads", () => {
    expect(() =>
      confirmPlanningLogSchema.parse({
        log: {
          kind: "run",
          date: "2026-12-04",
          runType: "outdoor",
          distanceM: -1,
          durationSec: 100,
          avgHr: null,
          maxHr: null,
          notes: null
        }
      })
    ).toThrow();
  });
});
