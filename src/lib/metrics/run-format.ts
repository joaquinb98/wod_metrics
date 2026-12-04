/** Format seconds as m:ss or h:mm:ss. */
export function formatDuration(totalSec: number): string {
  if (!Number.isFinite(totalSec) || totalSec < 0) return "—";
  const sec = Math.round(totalSec);
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Pace as min/km from duration (s) and distance (m). */
export function paceSecPerKm(durationSec: number, distanceM: number): number | null {
  if (!Number.isFinite(durationSec) || !Number.isFinite(distanceM) || distanceM <= 0 || durationSec <= 0) {
    return null;
  }
  return durationSec / (distanceM / 1000);
}

export function formatPace(secPerKm: number | null): string {
  if (secPerKm == null || !Number.isFinite(secPerKm) || secPerKm <= 0) return "—";
  return `${formatDuration(secPerKm)} /km`;
}

/**
 * Parse "mm:ss" or "h:mm:ss" into seconds.
 * Also accepts a plain integer string as total seconds.
 */
export function parseDurationToSec(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^\d+$/.test(trimmed)) {
    const n = Number(trimmed);
    return n > 0 ? n : null;
  }

  const parts = trimmed.split(":").map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;

  let sec: number;
  if (parts.length === 2) {
    const [m, s] = parts;
    if (s >= 60) return null;
    sec = m * 60 + s;
  } else if (parts.length === 3) {
    const [h, m, s] = parts;
    if (m >= 60 || s >= 60) return null;
    sec = h * 3600 + m * 60 + s;
  } else {
    return null;
  }

  return sec > 0 ? Math.round(sec) : null;
}

export function metersToKm(meters: number): number {
  return Math.round((meters / 1000) * 1000) / 1000;
}

export function kmToMeters(km: number): number {
  return Math.round(km * 1000 * 1000) / 1000;
}

export const RUN_TYPE_LABELS: Record<"outdoor" | "indoor" | "intervals", string> = {
  outdoor: "Outdoor run",
  indoor: "Indoor / treadmill",
  intervals: "Intervals"
};

export type RunSplitChartPoint = {
  label: string;
  paceMin: number | null;
  hr: number | null;
};

export function buildSplitChartPoints(
  splits: Array<{ split_index: number; distance_m: number; duration_sec: number; avg_hr: number | null }>
): RunSplitChartPoint[] {
  return splits.map((s) => {
    const pace = paceSecPerKm(s.duration_sec, s.distance_m);
    return {
      label: `Km ${s.split_index}`,
      paceMin: pace == null ? null : Math.round((pace / 60) * 100) / 100,
      hr: s.avg_hr
    };
  });
}
