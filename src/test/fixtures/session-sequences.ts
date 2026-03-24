import type { DbRow } from "@/types/database";

export const exerciseId = "exercise-1";
export const userId = "user-1";

export const sessionSequence: DbRow<"session">[] = [
  {
    id: "session-a",
    exercise_id: exerciseId,
    user_id: userId,
    date: "2026-01-10",
    comment: null,
    created_at: "2026-01-10T10:00:00.000Z"
  },
  {
    id: "session-b",
    exercise_id: exerciseId,
    user_id: userId,
    date: "2026-01-15",
    comment: null,
    created_at: "2026-01-15T10:00:00.000Z"
  },
  {
    id: "session-c",
    exercise_id: exerciseId,
    user_id: userId,
    date: "2026-01-20",
    comment: null,
    created_at: "2026-01-20T10:00:00.000Z"
  }
];

export const setSequenceBySessionId: Record<string, DbRow<"set">[]> = {
  "session-a": [
    {
      id: "set-a-1",
      session_id: "session-a",
      reps: 5,
      weight: 100,
      weight_unit: "kg",
      created_at: "2026-01-10T10:01:00.000Z"
    }
  ],
  "session-b": [
    {
      id: "set-b-1",
      session_id: "session-b",
      reps: 3,
      weight: 110,
      weight_unit: "kg",
      created_at: "2026-01-15T10:01:00.000Z"
    }
  ],
  "session-c": [
    {
      id: "set-c-1",
      session_id: "session-c",
      reps: 5,
      weight: 100,
      weight_unit: "kg",
      created_at: "2026-01-20T10:01:00.000Z"
    }
  ]
};
