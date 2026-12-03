import Link from "next/link";
import { ExerciseProgressChart } from "@/components/charts/exercise-progress-chart";
import { SessionHistoryList } from "@/components/sessions/session-history-list";
import { requireApprovedUserId } from "@/lib/auth/session";
import { getExerciseDetailPageData } from "@/server/queries/exercise-detail-page-query";

type ExerciseHistoryPageProps = {
  params: Promise<{
    exerciseId: string;
  }>;
};

/** No static/RSC cache for user-specific training data; avoids stale list after new sessions. */
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ExerciseHistoryPage({ params }: ExerciseHistoryPageProps) {
  const userId = await requireApprovedUserId();
  const { exerciseId } = await params;
  const { exercise, history, progressPoints } = await getExerciseDetailPageData(exerciseId, userId);

  return (
    <section className="app-panel space-y-5 overflow-hidden p-5 sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="page-eyebrow">{exercise.category}</p>
          <h1 className="page-title mt-2">{exercise.name}</h1>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            Progress, estimated strength, and complete session history.
          </p>
        </div>
        <Link
          href={{
            pathname: "/sessions/new",
            query: { exerciseId }
          }}
          className="inline-flex rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
        >
          Log {exercise.name}
        </Link>
      </div>

      <ExerciseProgressChart points={progressPoints} />
      <SessionHistoryList history={history} />
    </section>
  );
}
