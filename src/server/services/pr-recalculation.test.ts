import { beforeEach, describe, expect, it, vi } from "vitest";
import { recalculatePrLogForExercise } from "@/server/services/pr-recalculation";
import { exerciseId, sessionSequence, setSequenceBySessionId } from "@/test/fixtures/session-sequences";

const { listSessionsByExerciseIdMock, listSetsBySessionIdMock, replacePrLogsForExerciseMock } = vi.hoisted(() => ({
  listSessionsByExerciseIdMock: vi.fn(),
  listSetsBySessionIdMock: vi.fn(),
  replacePrLogsForExerciseMock: vi.fn()
}));

vi.mock("@/server/repositories/session-repo", () => ({
  listSessionsByExerciseId: listSessionsByExerciseIdMock
}));

vi.mock("@/server/repositories/set-repo", () => ({
  listSetsBySessionId: listSetsBySessionIdMock
}));

vi.mock("@/server/repositories/pr-log-repo", () => ({
  replacePrLogsForExercise: replacePrLogsForExerciseMock
}));

describe("pr-recalculation service", () => {
  const userId = "user-1";

  beforeEach(() => {
    vi.clearAllMocks();
    listSessionsByExerciseIdMock.mockResolvedValue(sessionSequence);
    listSetsBySessionIdMock.mockImplementation(async (sessionId: string) => setSequenceBySessionId[sessionId] ?? []);
    replacePrLogsForExerciseMock.mockResolvedValue([]);
  });

  it("rebuilds deterministic PR entries from session history", async () => {
    const result = await recalculatePrLogForExercise(exerciseId, userId);

    expect(result.exerciseId).toBe(exerciseId);
    expect(result.processedSessions).toBe(3);
    expect(result.prCount).toBe(2);
    expect(replacePrLogsForExerciseMock).toHaveBeenCalledTimes(1);
    expect(replacePrLogsForExerciseMock).toHaveBeenCalledWith(
      exerciseId,
      [
        expect.objectContaining({ session_id: "session-a" }),
        expect.objectContaining({ session_id: "session-b" })
      ],
      userId,
      undefined
    );
  });

  it("returns identical output for repeated runs", async () => {
    await recalculatePrLogForExercise(exerciseId, userId);
    const firstPayload = replacePrLogsForExerciseMock.mock.calls[0][1];

    await recalculatePrLogForExercise(exerciseId, userId);
    const secondPayload = replacePrLogsForExerciseMock.mock.calls[1][1];

    expect(secondPayload).toEqual(firstPayload);
  });
});
