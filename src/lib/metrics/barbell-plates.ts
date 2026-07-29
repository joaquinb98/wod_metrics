/** Exact conversion (IP). */
const LB_PER_KG = 2.2046226218;
const EPS = 0.0001;

/** 20 kg Olympic / typical CF bar (men). */
export const DEFAULT_BAR_KG = 20;
/** 45 lb bar (US). */
export const DEFAULT_BAR_LB = 45;

/** Common kg bumpers, largest first. */
export const KG_PLATES_DESC = [25, 20, 15, 10, 5, 2.5, 1.25, 0.5, 0.25] as const;
/** Common lb plates, largest first. */
export const LB_PLATES_DESC = [45, 35, 25, 10, 5, 2.5, 1.25] as const;

export function kgToLb(kg: number): number {
  return Math.round(kg * LB_PER_KG * 10) / 10;
}

export function lbToKg(lb: number): number {
  return Math.round((lb / LB_PER_KG) * 10) / 10;
}

export type PlateCount = { weight: number; count: number };

export type BarbellPlateResult = {
  bar: number;
  total: number;
  perSide: number;
  unit: "kg" | "lb";
  plates: PlateCount[];
  /** Unmatched weight on one side with the standard set (missing micro, etc.) */
  remainderPerSide: number;
};

/**
 * Load each side of the bar (symmetric) with a greedy set of plate sizes.
 * `perSide` = load on one side only.
 */
export function greedyPlatesForOneSide(
  perSide: number,
  plateDenominations: readonly number[]
): { plates: PlateCount[]; remainder: number } {
  if (perSide < -EPS) {
    return { plates: [], remainder: 0 };
  }
  let remaining = perSide;
  const plates: PlateCount[] = [];
  for (const w of plateDenominations) {
    if (remaining < EPS) break;
    const c = Math.floor((remaining + EPS) / w);
    if (c > 0) {
      plates.push({ weight: w, count: c });
      remaining -= c * w;
    }
  }
  return { plates, remainder: Math.max(0, Math.round(remaining * 1000) / 1000) };
}

export function barbellPlatesKgs(
  totalKg: number,
  barKg: number = DEFAULT_BAR_KG
): BarbellPlateResult | { error: string } {
  if (totalKg < barKg - EPS) {
    return { error: "Total load is below the bar (assuming a 20 kg barbell)." };
  }
  const perSide = (totalKg - barKg) / 2;
  const { plates, remainder } = greedyPlatesForOneSide(perSide, KG_PLATES_DESC);
  return {
    bar: barKg,
    total: totalKg,
    perSide: Math.round(perSide * 1000) / 1000,
    unit: "kg",
    plates,
    remainderPerSide: remainder
  };
}

/** Total in lb, 45 lb bar, greedy US plates. */
export function barbellPlatesLbs(
  totalLb: number,
  barLb: number = DEFAULT_BAR_LB
): BarbellPlateResult | { error: string } {
  if (totalLb < barLb - EPS) {
    return { error: "Total load is below the bar (assuming a 45 lb barbell)." };
  }
  const perSide = (totalLb - barLb) / 2;
  const { plates, remainder } = greedyPlatesForOneSide(perSide, LB_PLATES_DESC);
  return {
    bar: barLb,
    total: totalLb,
    perSide: Math.round(perSide * 100) / 100,
    unit: "lb",
    plates,
    remainderPerSide: remainder
  };
}

/** Convert total kg to lb, then use US plate set. */
export function barbellPlatesLbsFromTotalKg(
  totalKg: number
): BarbellPlateResult | { error: string } {
  const totalLb = totalKg * LB_PER_KG;
  return barbellPlatesLbs(Math.round(totalLb * 100) / 100);
}

/**
 * e.g. "2×20, 1×5" per side.
 */
export function formatPerSidePlates(
  plateCounts: PlateCount[],
  _unit: "kg" | "lb"
): string {
  if (plateCounts.length === 0) {
    return "none";
  }
  return plateCounts
    .map(({ weight, count }) => (count > 1 ? `${count}×${weight}` : `1×${weight}`))
    .join(", ");
}

export function formatBarbellPlatesLine(info: BarbellPlateResult): string {
  const u = info.unit;
  const p = formatPerSidePlates(info.plates, u);
  const rest =
    info.remainderPerSide > 0.05
      ? `; ~${info.remainderPerSide.toFixed(2)} ${u} per side not covered (closest stack)`
      : "";
  return `Bar ${info.bar} ${u} + per side: ${p}${rest}`;
}
