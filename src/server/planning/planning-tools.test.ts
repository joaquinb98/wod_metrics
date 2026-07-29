import { describe, expect, it } from "vitest";
import { chooseBestExerciseMatch, normalizeExerciseName } from "@/server/planning/planning-tools";
import type { DbRow } from "@/types/database";

describe("planning tools exercise matching", () => {
  const exercises: DbRow<"exercise">[] = [
    {
      id: "1",
      name: "Pull Ups",
      category: "gymnastics",
      user_id: "user-1",
      created_at: "2026-01-01T00:00:00.000Z"
    },
    {
      id: "2",
      name: "Clean and Jerk",
      category: "weightlifting",
      user_id: "user-1",
      created_at: "2026-01-01T00:00:00.000Z"
    },
    {
      id: "3",
      name: "Dumbbell Row",
      category: "gym",
      user_id: "user-1",
      created_at: "2026-01-01T00:00:00.000Z"
    }
  ];

  it("normalizes common exercise-name variations", () => {
    expect(normalizeExerciseName("Pull-Ups")).toBe("pull up");
    expect(normalizeExerciseName("Strict Pull Ups")).toBe("pull up");
    expect(normalizeExerciseName("Clean and Jerk")).toBe("clean jerk");
  });

  it("matches natural-language variants to stored exercises", () => {
    expect(chooseBestExerciseMatch("pull-ups", exercises)?.name).toBe("Pull Ups");
    expect(chooseBestExerciseMatch("strict pull up", exercises)?.name).toBe("Pull Ups");
    expect(chooseBestExerciseMatch("clean jerk", exercises)?.name).toBe("Clean and Jerk");
    expect(chooseBestExerciseMatch("db row", exercises)?.name).toBe("Dumbbell Row");
  });
});
