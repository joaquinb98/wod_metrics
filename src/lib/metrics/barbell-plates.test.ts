import { describe, expect, it } from "vitest";
import { barbellPlatesKgs, greedyPlatesForOneSide, kgToLb, DEFAULT_BAR_KG } from "./barbell-plates";

describe("kgToLb", () => {
  it("rounds to 0.1", () => {
    expect(kgToLb(100)).toBe(220.5);
  });
});

describe("barbellPlatesKgs", () => {
  it("splits 100 kg: 20 bar + 40 per side = 25+15", () => {
    const r = barbellPlatesKgs(100);
    expect("error" in r).toBe(false);
    if (!("error" in r)) {
      expect(r.bar).toBe(DEFAULT_BAR_KG);
      expect(r.plates).toEqual([
        { weight: 25, count: 1 },
        { weight: 15, count: 1 }
      ]);
      expect(r.remainderPerSide).toBeLessThan(0.1);
    }
  });
});

describe("greedyPlatesForOneSide", () => {
  it("uses largest plates first", () => {
    const g = greedyPlatesForOneSide(42.5, [25, 20, 15, 10, 5, 2.5, 1.25]);
    expect(g.plates.map((p) => p.weight)).toEqual([25, 15, 2.5]);
  });
});
