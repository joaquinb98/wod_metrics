import { describe, expect, it } from "vitest";
import {
  formatDuration,
  formatPace,
  kmToMeters,
  metersToKm,
  paceSecPerKm,
  parseDurationToSec
} from "@/lib/metrics/run-format";

describe("run-format", () => {
  it("parses mm:ss and h:mm:ss", () => {
    expect(parseDurationToSec("42:18")).toBe(42 * 60 + 18);
    expect(parseDurationToSec("1:05:02")).toBe(3600 + 5 * 60 + 2);
    expect(parseDurationToSec("0:45")).toBe(45);
    expect(parseDurationToSec("bad")).toBeNull();
    expect(parseDurationToSec("5:99")).toBeNull();
  });

  it("formats duration and pace", () => {
    expect(formatDuration(42 * 60 + 18)).toBe("42:18");
    expect(formatDuration(3600 + 5)).toBe("1:00:05");
    expect(formatPace(paceSecPerKm(42 * 60 + 18, 8240))).toBe("5:08 /km");
  });

  it("converts km and meters", () => {
    expect(kmToMeters(8.24)).toBe(8240);
    expect(metersToKm(8240)).toBe(8.24);
  });
});
