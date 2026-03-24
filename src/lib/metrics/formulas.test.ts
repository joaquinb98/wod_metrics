import { describe, expect, it } from "vitest";
import { estimateOneRepMax } from "@/lib/metrics/formulas";

describe("estimateOneRepMax", () => {
  it("calculates epley 1RM for weighted sets", () => {
    const result = estimateOneRepMax({ reps: 5, weight: 100 });
    expect(result).toBeCloseTo(116.6667, 4);
  });

  it("returns null for gymnastics sets with null weight", () => {
    const result = estimateOneRepMax({ reps: 20, weight: null });
    expect(result).toBeNull();
  });
});
