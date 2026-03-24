import Link from "next/link";
import { calculateSessionMetrics } from "@/lib/metrics/session-metrics";
import { requireApprovedUserId } from "@/lib/auth/session";
import { formatDateDdMmYyyy } from "@/lib/ui/date-format";
import { getExerciseById } from "@/server/repositories/exercise-repo";
import { getSessionWithSets } from "@/server/repositories/session-repo";

type SessionDetailPageProps = {
  params: Promise<{
    sessionId: string;
  }>;
};

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export default async function SessionDetailPage({ params }: SessionDetailPageProps) {
  const userId = await requireApprovedUserId();
  const { sessionId } = await params;
  const { session, sets } = await getSessionWithSets(sessionId, userId);
  const exercise = await getExerciseById(session.exercise_id, userId);
  const metrics = calculateSessionMetrics(
    sets.map((setEntry) => ({
      reps: setEntry.reps,
      weight: setEntry.weight,
      weightUnit: setEntry.weight_unit
    }))
  );

  return (
    <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:ring-slate-700/50">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Session Details</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {exercise.name} · {formatDateDdMmYyyy(session.date)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/sessions/${session.id}/edit`}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Edit
          </Link>
          <Link
            href={`/exercises/${exercise.id}`}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Back to exercise
          </Link>
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900/65 dark:ring-slate-700/50 sm:grid-cols-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Total reps: <span className="font-semibold text-slate-900 dark:text-slate-100">{metrics.totalReps}</span>
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Total volume:{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">{formatNumber(metrics.totalVolume)} kg</span>
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Daily max 1RM:{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {metrics.dailyMax1Rm === null ? "-" : `${formatNumber(metrics.dailyMax1Rm)} kg`}
          </span>
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/65">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sets</h2>
        <div className="mt-3 space-y-1">
          {sets.map((setEntry, index) => (
            <p key={setEntry.id} className="text-sm text-slate-700 dark:text-slate-300">
              Set {index + 1}: {setEntry.reps} reps{" "}
              {setEntry.weight === null ? "(bodyweight)" : `@ ${setEntry.weight} ${setEntry.weight_unit}`}
            </p>
          ))}
        </div>
      </div>

      {session.comment ? (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900/65 dark:text-slate-300">
          {session.comment}
        </div>
      ) : null}
    </section>
  );
}
