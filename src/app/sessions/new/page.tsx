import { SessionForm } from "@/components/sessions/session-form";
import { requireApprovedUserId } from "@/lib/auth/session";
import { listExercises } from "@/server/repositories/exercise-repo";
import type { DbRow } from "@/types/database";

type NewSessionPageProps = {
  searchParams: Promise<{
    exerciseId?: string;
  }>;
};

export default async function NewSessionPage({ searchParams }: NewSessionPageProps) {
  const userId = await requireApprovedUserId();
  const { exerciseId } = await searchParams;
  let exercises: DbRow<"exercise">[] = [];
  let warning: string | null = null;

  try {
    exercises = await listExercises(userId);
  } catch (error) {
    warning = error instanceof Error ? error.message : "Unable to load exercises.";
  }

  return (
    <section className="app-panel p-5 sm:p-7">
      <p className="page-eyebrow">Track your work</p>
      <h1 className="page-title mt-2">Log workout</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
        Record your movement, working sets, and notes for the day.
      </p>
      {warning ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          Data is unavailable right now: {warning}
        </p>
      ) : null}
      <div className="mt-6">
        <SessionForm exercises={exercises} initialExerciseId={exerciseId} />
      </div>
    </section>
  );
}
