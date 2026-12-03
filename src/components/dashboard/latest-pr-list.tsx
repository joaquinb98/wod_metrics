import { PendingLink } from "@/components/navigation/pending-link";
import { formatDateDdMmYyyy } from "@/lib/ui/date-format";
import type { LatestPrItem } from "@/server/queries/dashboard-query";

type LatestPrListProps = {
  items: LatestPrItem[];
};

export function LatestPrList({ items }: LatestPrListProps) {
  return (
    <section className="app-panel p-5">
      <p className="page-eyebrow">Momentum</p>
      <h2 className="mt-1 text-lg font-bold text-slate-950 dark:text-white">Latest PRs</h2>

      {items.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No PR entries yet.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li key={item.id} className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-white/[0.07] dark:bg-white/[0.035]">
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
