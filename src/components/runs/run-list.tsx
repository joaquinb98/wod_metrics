import { PendingLink } from "@/components/navigation/pending-link";
import { formatDateDdMmYyyy } from "@/lib/ui/date-format";
import {
  formatDuration,
  formatPace,
  metersToKm,
  paceSecPerKm,
  RUN_TYPE_LABELS
} from "@/lib/metrics/run-format";
import type { DbRow } from "@/types/database";

type RunListProps = {
  runs: DbRow<"run_session">[];
};

export function RunList({ runs }: RunListProps) {
  if (runs.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center dark:border-slate-600 dark:bg-white/[0.03]">
        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">No runs logged yet</p>
        <p className="mt-2 text-sm text-slate-500">
          Log distance, time, and optional Watch splits from your Apple Fitness summary.
        </p>
        <PendingLink
          href="/runs/new"
          className="mt-4 inline-flex rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-500"
        >
          Log your first run
        </PendingLink>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {runs.map((run) => {
        const pace = formatPace(paceSecPerKm(run.duration_sec, run.distance_m));
        return (
          <li key={run.id}>
            <PendingLink
              href={`/runs/${run.id}`}
              className="block rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:border-blue-300 dark:border-white/[0.07] dark:bg-white/[0.03] dark:hover:border-cyan-400/40"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-950 dark:text-white">
                    {RUN_TYPE_LABELS[run.run_type]} · {formatDateDdMmYyyy(run.date)}
                  </p>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    {metersToKm(run.distance_m)} km · {formatDuration(run.duration_sec)} · {pace}
                  </p>
                </div>
                {run.avg_hr != null ? (
                  <p className="text-xs font-medium text-slate-500">
                    HR {run.avg_hr}
                    {run.max_hr != null ? ` / ${run.max_hr}` : ""}
                  </p>
                ) : null}
              </div>
            </PendingLink>
          </li>
        );
      })}
    </ul>
  );
}
