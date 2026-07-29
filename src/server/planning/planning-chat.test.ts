import { beforeEach, describe, expect, it, vi } from "vitest";
import { runPlanningChat } from "@/server/planning/planning-chat";

const { getUserPlanningContextMock, buildContextPromptMock, executePlanningToolCallsMock } = vi.hoisted(() => ({
  getUserPlanningContextMock: vi.fn(),
  buildContextPromptMock: vi.fn(),
  executePlanningToolCallsMock: vi.fn()
}));

vi.mock("@/server/planning/get-user-context", () => ({
  getUserPlanningContext: getUserPlanningContextMock,
  buildContextPrompt: buildContextPromptMock
}));

vi.mock("@/server/planning/planning-tools", () => ({
  executePlanningToolCalls: executePlanningToolCallsMock
}));

describe("planning chat orchestration", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    process.env.OPENAI_API_KEY = "test-key";
    process.env.OPENAI_PLANNING_MODEL = "test-model";

    getUserPlanningContextMock.mockResolvedValue({ exercises: [], recentSessionsSummary: "none" });
    buildContextPromptMock.mockReturnValue("base context");
  });

  it("uses retrieval tools when the decision step requests them", async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  needsTools: true,
                  answerDirectly: false,
                  rationale: "Need exact last session.",
                  toolCalls: [{ tool: "getLastSessionForExercise", args: { query: "pull ups" } }]
                })
              }
            }
          ]
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: "Final answer based on retrieved session." } }]
        })
      });

    executePlanningToolCallsMock.mockResolvedValue([
      {
        tool: "getLastSessionForExercise",
        ok: true,
        summary: "Exercise: Pull Ups\nDate: 2026-07-08\nSets: 6 reps (bodyweight), 6 reps (bodyweight)"
      }
    ]);

    const result = await runPlanningChat("user-1", {
      message: "give me my last pull ups session",
      history: []
    });

    expect(executePlanningToolCallsMock).toHaveBeenCalledWith("user-1", [
      { tool: "getLastSessionForExercise", args: { query: "pull ups" } }
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.reply).toBe("Final answer based on retrieved session.");
  });

  it("skips retrieval when the decision step says base context is enough", async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  needsTools: false,
                  answerDirectly: true,
                  rationale: "General coaching question.",
                  toolCalls: []
                })
              }
            }
          ]
        })
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [{ message: { content: "General coaching answer." } }]
        })
      });

    const result = await runPlanningChat("user-1", {
      message: "how can I improve my clean and jerk?",
      history: []
    });

    expect(executePlanningToolCallsMock).not.toHaveBeenCalled();
    expect(result.reply).toBe("General coaching answer.");
  });
});
