export type InsightTone = "encourage" | "warn" | "suggest" | "celebrate";

export type InsightCard = {
  id: string;
  title: string;
  body: string;
  tone: InsightTone;
  ctaHref?: string;
  ctaLabel?: string;
};

export type RunningMonthRollup = {
  from: string;
  to: string;
  runCount: number;
  totalDistanceKm: number;
  totalDurationSec: number;
  avgPaceSecPerKm: number | null;
  avgPaceLabel: string;
  byType: { outdoor: number; indoor: number; intervals: number };
};

export type RunningRecentLine = {
  id: string;
  date: string;
  typeLabel: string;
  distanceKm: number;
  durationLabel: string;
  paceLabel: string;
  avgHr: number | null;
  notes: string | null;
};

export type StrengthHighlights = {
  sessionsThisMonth: number;
  totalMonthlyVolumeKg: number;
  mostTrainedExercise: { id: string; name: string; sessionCount: number } | null;
  latestPrs: Array<{ exerciseName: string; rmValueKg: number; detectedAt: string }>;
  inactiveExercises: Array<{ id: string; name: string; daysSinceLastSession: number | null }>;
};

export type UserTrainingSummary = {
  today: string;
  strengthPrompt: string;
  strengthHighlights: StrengthHighlights | null;
  runningMonth: RunningMonthRollup | null;
  recentRuns: RunningRecentLine[];
  promptText: string;
};
