import type { DbRow, ExerciseCategory } from "@/types/database";

export type Exercise = DbRow<"exercise">;
export type Session = DbRow<"session">;
export type SetEntry = DbRow<"set">;
export type PrLogEntry = DbRow<"pr_log">;
export type OwnedEntity = Exercise | Session | PrLogEntry;

export type SessionWithSets = Session & {
  sets: SetEntry[];
};

export type ExerciseWithSessions = Exercise & {
  sessions: SessionWithSets[];
};

export type Category = ExerciseCategory;
