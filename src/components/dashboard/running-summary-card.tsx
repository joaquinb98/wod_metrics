import { PendingLink } from "@/components/navigation/pending-link";
import { ArrowRightIcon } from "@/components/ui/app-icons";
import {
  formatDuration,
  formatPace,
  metersToKm,
  paceSecPerKm
} from "@/lib/metrics/run-format";
import { formatDateDdMmYyyy } from "@/lib/ui/date-format";
import type { DbRow } from "@/types/database";

type RunningSummaryCardProps = {
  runsThisMonth: DbRow<"run_session">[];
  latestRun: DbRow<"run_session"> | null;
};

export function RunningSummaryCard({ runsThisMonth, latestRun }: RunningSummaryCardProps) {
  const distanceM = runsThisMonth.reduce((sum, r) => sum + r.distance_m, 0);
  const count = runsThisMonth.length;

  return (
    <section className="app-panel relative overflow-hidden p-5">
      <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-teal-400/10 blur-2xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Running
          </p>
          <p className="mt-3 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
            {metersToKm(distanceM)}
            <span className="ml-1.5 text-sm font-semibold text-slate-400">km this month</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {count === 0
              ? "No runs logged this month"
              : `${count} run${count === 1 ? "" : "s"} · last ${
                  latestRun
                    ? `${metersToKm(latestRun.distance_m)} km on ${formatDateDdMmYyyy(latestRun.date)} @ ${formatPace(
                        paceSecPerKm(latestRun.duration_sec, latestRun.distance_m)
                      )}`
                    : "—"
                }`}
          </p>
          {latestRun ? (
            <p className="mt-2 text-xs text-slate-500">
              Last duration {formatDuration(latestRun.duration_sec)}
              {latestRun.avg_hr != null ? ` · avg HR ${latestRun.avg_hr}` : ""}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col items-end gap-2">
          <PendingLink
            href="/runs/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-500"
          >
            Log run
          </PendingLink>
          <PendingLink
            href="/runs"
            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-600 dark:text-teal-300"
          >
            View runs
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </PendingLink>
        </div>
      </div>
    </section>
  );
}
