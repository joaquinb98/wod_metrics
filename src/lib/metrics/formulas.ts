import type { OneRmFormula, SetForMetrics } from "@/lib/metrics/types";

function epley(weight: number, reps: number): number {
  return weight * (1 + reps / 30);
}

export function estimateOneRepMax(setEntry: SetForMetrics, formula: OneRmFormula = "epley"): number | null {
  if (setEntry.weight === null) {
    return null;
  }

  if (formula === "epley") {
    return epley(setEntry.weight, setEntry.reps);
  }

  return null;
}
