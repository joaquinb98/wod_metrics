import { DataExportImport } from "@/components/settings/data-export-import";
import { ExerciseList } from "@/components/exercises/exercise-list";
import { requireApprovedUserId } from "@/lib/auth/session";
import { getAppUserById } from "@/server/repositories/app-users-repo";
import { listExercises } from "@/server/repositories/exercise-repo";
import type { DbRow } from "@/types/database";

export default async function ExercisesPage() {
  const userId = await requireApprovedUserId();
  const appUser = await getAppUserById(userId);
  const isAdmin = appUser?.role === "admin";

  let exercises: DbRow<"exercise">[] = [];
  let warning: string | null = null;

  try {
    exercises = await listExercises(userId);
  } catch (error) {
    warning = error instanceof Error ? error.message : "Unable to load exercises.";
  }

  return (
    <section className="app-panel p-5 sm:p-7">
      <p className="page-eyebrow">Movement library</p>
      <h1 className="page-title mt-2">Exercises</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
        Manage the movements you track and review their training history.
      </p>
      {warning ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          Data is unavailable right now: {warning}
        </p>
      ) : null}
      {isAdmin ? (
        <div className="mt-6">
          <DataExportImport />
        </div>
      ) : null}
      <div className="mt-6">
        <ExerciseList initialExercises={exercises} />
      </div>
    </section>
  );
}
