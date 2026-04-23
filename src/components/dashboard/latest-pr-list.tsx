import { PendingLink } from "@/components/navigation/pending-link";
import { formatDateDdMmYyyy } from "@/lib/ui/date-format";
import type { LatestPrItem } from "@/server/queries/dashboard-query";

type LatestPrListProps = {
  items: LatestPrItem[];
};

export function LatestPrList({ items }: LatestPrListProps) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Latest PRs</h2>

      {items.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No PR entries yet.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li key={item.id} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200 dark:bg-slate-800/70 dark:ring-slate-700/50">
              <div className="flex items-center justify-between gap-2">
                <PendingLink
                  href={`/exercises/${item.exerciseId}`}
                  className="font-medium text-slate-900 hover:text-slate-700 dark:text-slate-100 dark:hover:text-blue-300"
                >
                  {item.exerciseName}
                </PendingLink>
                <span className="text-sm text-slate-700 dark:text-rose-300">
                  {item.rmValue.toFixed(2)} {item.rmUnit} 1RM
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{formatDateDdMmYyyy(item.detectedAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
