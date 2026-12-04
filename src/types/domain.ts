import type { DbRow, ExerciseCategory, RunType } from "@/types/database";

export type Exercise = DbRow<"exercise">;
export type Session = DbRow<"session">;
export type SetEntry = DbRow<"set">;
export type PrLogEntry = DbRow<"pr_log">;
export type RunSession = DbRow<"run_session">;
export type RunSplit = DbRow<"run_split">;
export type OwnedEntity = Exercise | Session | PrLogEntry | RunSession;

export type SessionWithSets = Session & {
  sets: SetEntry[];
};

export type ExerciseWithSessions = Exercise & {
  sessions: SessionWithSets[];
};

export type RunSessionWithSplits = RunSession & {
  splits: RunSplit[];
};

export type Category = ExerciseCategory;
export type { RunType };
