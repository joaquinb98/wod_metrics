export const chartTheme = {
  grid: "rgba(148, 163, 184, 0.18)",
  axis: "#94a3b8",
  tooltipBackground: "#0b1222",
  tooltipText: "#e2e8f0",
  volume: "#3b82f6",
  sessions: "#3b82f6",
  secondary: "#facc15",
  alert: "#f43f5e",
  exerciseSegments: ["#3b82f6", "#06b6d4", "#14b8a6", "#84cc16", "#f59e0b", "#f97316", "#ec4899", "#a855f7"]
} as const;

export function formatMonthLabel(value: string): string {
  const date = new Date(`${value}-01T00:00:00.000Z`);
  return date.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" });
}
