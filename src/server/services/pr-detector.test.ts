import { beforeEach, describe, expect, it, vi } from "vitest";
import { detectAndStorePr, evaluateSessionPr } from "@/server/services/pr-detector";

const { createPrLogEntryMock, getMaxRmValueForExerciseMock } = vi.hoisted(() => ({
  createPrLogEntryMock: vi.fn(),
  getMaxRmValueForExerciseMock: vi.fn()
}));

vi.mock("@/server/repositories/pr-log-repo", () => ({
  createPrLogEntry: createPrLogEntryMock,
  getMaxRmValueForExercise: getMaxRmValueForExerciseMock
}));

describe("pr-detector service", () => {
  const userId = "user-1";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("marks session as PR when no historical max exists", async () => {
    getMaxRmValueForExerciseMock.mockResolvedValueOnce(null);

    const result = await evaluateSessionPr({
      userId,
      exerciseId: "exercise-1",
      sets: [{ reps: 5, weight: 100 }]
    });

    expect(result.isPr).toBe(true);
    expect(result.currentValue).toBeCloseTo(116.6667, 4);
    expect(result.previousMax).toBeNull();
  });

  it("does not mark PR when current value is lower than historical max", async () => {
    getMaxRmValueForExerciseMock.mockResolvedValueOnce(130);

    const result = await evaluateSessionPr({
      userId,
      exerciseId: "exercise-1",
      sets: [{ reps: 5, weight: 100 }]
    });

    expect(result.isPr).toBe(false);
    expect(result.currentValue).toBeCloseTo(116.6667, 4);
    expect(result.previousMax).toBe(130);
  });

  it("writes PR log entry when detection is positive", async () => {
    getMaxRmValueForExerciseMock.mockResolvedValueOnce(100);
    createPrLogEntryMock.mockResolvedValueOnce({
      id: "pr-1",
      exercise_id: "exercise-1",
      session_id: "session-1",
      rm_value: 116.6667,
      detected_at: "2026-01-01T00:00:00.000Z"
    });

    const result = await detectAndStorePr({
      userId,
      exerciseId: "exercise-1",
      sessionId: "session-1",
      sessionDate: "2026-01-15",
      sets: [{ reps: 5, weight: 100 }]
    });

    expect(result.isPr).toBe(true);
    expect(createPrLogEntryMock).toHaveBeenCalledTimes(1);
    expect(createPrLogEntryMock).toHaveBeenCalledWith(
      {
        exercise_id: "exercise-1",
        session_id: "session-1",
        rm_value: expect.any(Number),
        detected_at: "2026-01-15T00:00:00.000Z"
      },
      userId,
      undefined
    );
    expect(result.prLogEntry).not.toBeNull();
  });
});
