import { PendingLink } from "@/components/navigation/pending-link";
import type { InactiveExerciseItem } from "@/server/queries/dashboard-query";

type InactiveExercisesProps = {
  items: InactiveExerciseItem[];
};

export function InactiveExercises({ items }: InactiveExercisesProps) {
  return (
    <section className="app-panel p-5">
      <p className="page-eyebrow">Needs attention</p>
      <h2 className="mt-1 text-lg font-bold text-slate-950 dark:text-white">Inactive exercises</h2>

      {items.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No inactive exercises right now.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.07] dark:bg-white/[0.035]">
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
