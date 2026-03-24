export type OneRmFormula = "epley";

export type WeightUnit = "kg" | "lb";

export type SetForMetrics = {
  reps: number;
  weight: number | null;
  weightUnit?: WeightUnit;
};

export type SessionMetrics = {
  dailyMax1Rm: number | null;
  totalReps: number;
  totalVolume: number;
};

export type PrEvaluation = {
  isPr: boolean;
  previousMax: number | null;
  currentValue: number | null;
};
