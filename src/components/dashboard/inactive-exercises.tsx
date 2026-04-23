import { PendingLink } from "@/components/navigation/pending-link";
import type { InactiveExerciseItem } from "@/server/queries/dashboard-query";

type InactiveExercisesProps = {
  items: InactiveExerciseItem[];
};

export function InactiveExercises({ items }: InactiveExercisesProps) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Inactive Exercises</h2>

      {items.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No inactive exercises right now.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 dark:bg-slate-800/70 dark:ring-slate-700/50">
              <PendingLink
                href={`/exercises/${item.id}`}
                className="font-medium text-slate-900 hover:text-slate-700 dark:text-slate-100 dark:hover:text-blue-300"
              >
                {item.name}
              </PendingLink>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {item.daysSinceLastSession === null ? "No sessions yet" : `${item.daysSinceLastSession} days ago`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
