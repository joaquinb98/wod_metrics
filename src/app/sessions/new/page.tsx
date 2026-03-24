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
    <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Session Entry</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">Log one session with date, sets, and optional comment.</p>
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
