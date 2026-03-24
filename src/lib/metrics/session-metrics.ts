import { estimateOneRepMax } from "@/lib/metrics/formulas";
import type { SessionMetrics, SetForMetrics } from "@/lib/metrics/types";

function normalizeWeightToKg(setEntry: SetForMetrics): number | null {
  if (setEntry.weight === null) {
    return null;
  }

  return setEntry.weightUnit === "lb" ? setEntry.weight * 0.45359237 : setEntry.weight;
}

export function calculateDailyMax1Rm(sets: SetForMetrics[]): number | null {
  const rmValues = sets
    .map((setEntry) =>
      estimateOneRepMax({
        reps: setEntry.reps,
        weight: normalizeWeightToKg(setEntry)
      })
    )
    .filter((value) => value !== null);

  if (rmValues.length === 0) {
    return null;
  }

  return Math.max(...rmValues);
}

export function calculateTotalReps(sets: SetForMetrics[]): number {
  return sets.reduce((acc, setEntry) => acc + setEntry.reps, 0);
}

export function calculateTotalVolume(sets: SetForMetrics[]): number {
  return sets.reduce((acc, setEntry) => {
    const normalizedWeight = normalizeWeightToKg(setEntry);
    if (normalizedWeight === null) {
      return acc;
    }

    return acc + normalizedWeight * setEntry.reps;
  }, 0);
}

export function calculateSessionMetrics(sets: SetForMetrics[]): SessionMetrics {
  return {
    dailyMax1Rm: calculateDailyMax1Rm(sets),
    totalReps: calculateTotalReps(sets),
    totalVolume: calculateTotalVolume(sets)
  };
}
