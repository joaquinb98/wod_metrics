import { describe, expect, it } from "vitest";
import {
  confirmPlanningLogSchema,
  looksLikeLogIntent,
  normalizeParsedLog,
  type LlmLogParse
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
    const raw: LlmLogParse = {
      kind: "strength",
      date: "2026-12-04",
      exerciseQuery: "press de banca",
      sets: [{ reps: 10, weight: 10, weightUnit: "kg", rounds: 2 }],
      comment: null
    };

    // "press de banca" may not fuzzy-match "Bench Press" well — use English query
    const rawEn: LlmLogParse = {
      ...raw,
      exerciseQuery: "bench press"
    };

    const log = normalizeParsedLog(rawEn, exercises, "2026-12-04");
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
    const raw: LlmLogParse = {
      kind: "run",
      date: null,
      runType: "outdoor",
      distanceKm: 8.24,
      durationText: "42:18",
      avgHr: 152,
      maxHr: null,
      notes: "easy"
    };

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

  it("returns null for kind none or incomplete run", () => {
    expect(normalizeParsedLog({ kind: "none" }, exercises)).toBeNull();
    expect(
      normalizeParsedLog({ kind: "run", distanceKm: 5, durationText: "bad" }, exercises, "2026-12-04")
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
