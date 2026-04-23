import { PendingLink } from "@/components/navigation/pending-link";
import { SessionDeleteButton } from "@/components/sessions/session-delete-button";
import { formatDateDdMmYyyy } from "@/lib/ui/date-format";
import type { ExerciseHistoryItem } from "@/server/queries/exercise-history-query";

type SessionHistoryListProps = {
  history: ExerciseHistoryItem[];
};

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export function SessionHistoryList({ history }: SessionHistoryListProps) {
  if (history.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500 dark:border-slate-600 dark:bg-slate-900/50 dark:text-slate-400">
        No sessions logged yet for this exercise.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {history.map((item) => (
        <li key={item.session.id} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/65">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">{formatDateDdMmYyyy(item.session.date)}</p>
              <p className="text-sm text-slate-600 dark:text-slate-400">{item.session.comment ?? "No comment"}</p>
            </div>
            <div className="flex items-center gap-2">
              <PendingLink
                href={`/sessions/${item.session.id}/edit`}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Edit session
              </PendingLink>
              <SessionDeleteButton
                sessionId={item.session.id}
                redirectTo={`/exercises/${item.session.exercise_id}`}
              />
            </div>
          </div>

          <div className="mt-3 grid gap-2 text-sm text-slate-600 dark:text-slate-400 sm:grid-cols-3">
            <p>Total reps: {item.metrics.totalReps}</p>
            <p>Total volume: {formatNumber(item.metrics.totalVolume)} kg</p>
            <p>Daily max 1RM: {item.metrics.dailyMax1Rm === null ? "-" : `${formatNumber(item.metrics.dailyMax1Rm)} kg`}</p>
          </div>

          <div className="mt-3 space-y-1">
            {item.sets.map((setEntry, index) => (
              <p key={setEntry.id} className="text-sm text-slate-700 dark:text-slate-300">
                Set {index + 1}: {setEntry.reps} reps{" "}
                {setEntry.weight === null ? "(bodyweight)" : `@ ${setEntry.weight} ${setEntry.weight_unit}`}
              </p>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
