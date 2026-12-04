import Link from "next/link";
import { notFound } from "next/navigation";
import { RunDeleteButton } from "@/components/runs/run-delete-button";
import { RunSplitCharts } from "@/components/runs/run-split-charts";
import { requireApprovedUserId } from "@/lib/auth/session";
import {
  buildSplitChartPoints,
  formatDuration,
  formatPace,
  metersToKm,
  paceSecPerKm,
  RUN_TYPE_LABELS
} from "@/lib/metrics/run-format";
import { formatDateDdMmYyyy } from "@/lib/ui/date-format";
import { NotFoundError } from "@/server/errors";
import { getRunWithSplits } from "@/server/repositories/run-repo";

type RunDetailPageProps = {
  params: Promise<{ runId: string }>;
};

export default async function RunDetailPage({ params }: RunDetailPageProps) {
  const userId = await requireApprovedUserId();
  const { runId } = await params;

  let runData: Awaited<ReturnType<typeof getRunWithSplits>>;
  try {
    runData = await getRunWithSplits(runId, userId);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  const { run, splits } = runData;
  const avgPace = paceSecPerKm(run.duration_sec, run.distance_m);
  const chartPoints = buildSplitChartPoints(splits);
  const bestSplitPace = splits
    .map((s) => paceSecPerKm(s.duration_sec, s.distance_m))
    .filter((p): p is number => p != null)
    .reduce<number | null>((best, p) => (best == null || p < best ? p : best), null);

  return (
    <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:ring-slate-700/50">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {RUN_TYPE_LABELS[run.run_type]}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">{formatDateDdMmYyyy(run.date)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/runs/${run.id}/edit`}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Edit
          </Link>
          <Link
            href="/runs"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            All runs
          </Link>
          <RunDeleteButton runId={run.id} />
        </div>
      </div>

      <div className="grid gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200 dark:bg-slate-900/40 dark:ring-slate-700/50 sm:grid-cols-2 lg:grid-cols-4">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Distance:{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {metersToKm(run.distance_m)} km
          </span>
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Time:{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {formatDuration(run.duration_sec)}
          </span>
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Avg pace:{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">{formatPace(avgPace)}</span>
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          HR:{" "}
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {run.avg_hr == null && run.max_hr == null
              ? "—"
              : `${run.avg_hr ?? "—"} / ${run.max_hr ?? "—"}`}
          </span>
        </p>
      </div>

      {(run.elev_gain_m != null || run.calories != null || bestSplitPace != null) && (
        <p className="text-sm text-slate-500">
          {[
            run.elev_gain_m != null ? `Elev +${run.elev_gain_m} m` : null,
            run.calories != null ? `${run.calories} kcal` : null,
            bestSplitPace != null ? `Best split ${formatPace(bestSplitPace)}` : null
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}

      {splits.length > 0 ? (
        <>
          <RunSplitCharts points={chartPoints} />
          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/65">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Splits</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[320px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-700">
                    <th className="py-2 pr-3 font-medium">Km</th>
                    <th className="py-2 pr-3 font-medium">Distance</th>
                    <th className="py-2 pr-3 font-medium">Pace</th>
                    <th className="py-2 font-medium">HR</th>
                  </tr>
                </thead>
                <tbody>
                  {splits.map((s) => {
                    const pace = paceSecPerKm(s.duration_sec, s.distance_m);
                    const isBest = bestSplitPace != null && pace != null && pace === bestSplitPace;
                    return (
                      <tr
                        key={s.id}
                        className={`border-b border-slate-100 dark:border-slate-800 ${
                          isBest ? "bg-emerald-50/80 dark:bg-emerald-500/10" : ""
                        }`}
                      >
                        <td className="py-2 pr-3 text-slate-800 dark:text-slate-200">{s.split_index}</td>
                        <td className="py-2 pr-3 text-slate-700 dark:text-slate-300">
                          {metersToKm(s.distance_m)} km
                        </td>
                        <td className="py-2 pr-3 text-slate-700 dark:text-slate-300">{formatPace(pace)}</td>
                        <td className="py-2 text-slate-700 dark:text-slate-300">
                          {s.avg_hr == null ? "—" : `${s.avg_hr} bpm`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}

      {run.notes ? (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900/65 dark:text-slate-300">
          {run.notes}
        </div>
      ) : null}
    </section>
  );
}
