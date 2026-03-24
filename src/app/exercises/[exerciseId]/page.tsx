import Link from "next/link";
import { ExerciseProgressChart } from "@/components/charts/exercise-progress-chart";
import { SessionHistoryList } from "@/components/sessions/session-history-list";
import { requireApprovedUserId } from "@/lib/auth/session";
import { getExerciseHistory } from "@/server/queries/exercise-history-query";
import { getExerciseProgress } from "@/server/queries/exercise-progress-query";

type ExerciseHistoryPageProps = {
  params: Promise<{
    exerciseId: string;
  }>;
};

export default async function ExerciseHistoryPage({ params }: ExerciseHistoryPageProps) {
  const userId = await requireApprovedUserId();
  const { exerciseId } = await params;
  const [{ exercise, history }, progressPoints] = await Promise.all([
    getExerciseHistory(exerciseId, userId),
    getExerciseProgress(exerciseId, userId)
  ]);

  return (
    <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{exercise.name}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">Session history (newest first)</p>
        </div>
        <Link
          href={{
            pathname: "/sessions/new",
            query: { exerciseId }
          }}
          className="rounded-xl bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-400"
        >
          Add session
        </Link>
      </div>

      <ExerciseProgressChart points={progressPoints} />
      <SessionHistoryList history={history} />
    </section>
  );
}
