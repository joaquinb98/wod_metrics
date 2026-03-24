import { describe, expect, it } from "vitest";
import {
  calculateDailyMax1Rm,
  calculateSessionMetrics,
  calculateTotalReps,
  calculateTotalVolume
} from "@/lib/metrics/session-metrics";

describe("session metrics", () => {
  it("computes daily max 1RM from weighted sets", () => {
    const result = calculateDailyMax1Rm([
      { reps: 5, weight: 100 },
      { reps: 3, weight: 110 },
      { reps: 8, weight: 90 }
    ]);

    expect(result).toBeCloseTo(121, 2);
  });

  it("computes total reps for gymnastics sets", () => {
    const reps = calculateTotalReps([
      { reps: 12, weight: null },
      { reps: 10, weight: null },
      { reps: 8, weight: null }
    ]);

    expect(reps).toBe(30);
  });

  it("computes volume from weighted sets and ignores null weights", () => {
    const volume = calculateTotalVolume([
      { reps: 5, weight: 100 },
      { reps: 10, weight: null },
      { reps: 3, weight: 110 }
    ]);

    expect(volume).toBe(830);
  });

  it("normalizes lb inputs to kg for calculations", () => {
    const metrics = calculateSessionMetrics([
      { reps: 5, weight: 220, weightUnit: "lb" },
      { reps: 8, weight: 60, weightUnit: "kg" }
    ]);

    expect(metrics.totalReps).toBe(13);
    expect(metrics.totalVolume).toBeCloseTo(978.95, 2);
    expect(metrics.dailyMax1Rm).toBeCloseTo(116.42, 2);
  });

  it("returns a full session metrics object", () => {
    const metrics = calculateSessionMetrics([
      { reps: 5, weight: 100 },
      { reps: 10, weight: null }
    ]);

    expect(metrics.totalReps).toBe(15);
    expect(metrics.totalVolume).toBe(500);
    expect(metrics.dailyMax1Rm).toBeCloseTo(116.6667, 4);
  });
});
