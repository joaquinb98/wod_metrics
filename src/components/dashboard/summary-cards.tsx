type SummaryCardsProps = {
  totalMonthlyVolume: number;
  sessionsThisMonth: number;
  mostTrainedExercise: { name: string; sessionCount: number } | null;
};

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export function SummaryCards({ totalMonthlyVolume, sessionsThisMonth, mostTrainedExercise }: SummaryCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <article className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_0_30px_rgba(59,130,246,0.12)] dark:ring-slate-700/50">
        <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Monthly Volume</p>
        <div className="mt-2 flex items-center justify-between">
          <p className="text-2xl font-semibold text-slate-900 dark:text-blue-300">{formatNumber(totalMonthlyVolume)}</p>
          <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-slate-700/80 text-[10px] text-slate-700 dark:border-blue-400/70 dark:text-blue-200">
            VOL
          </div>
        </div>
      </article>

      <article className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_0_30px_rgba(34,197,94,0.12)] dark:ring-slate-700/50">
        <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Sessions This Month</p>
        <div className="mt-2 flex items-center justify-between">
          <p className="text-2xl font-semibold text-slate-900 dark:text-emerald-300">{sessionsThisMonth}</p>
          <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-slate-700/80 text-[10px] text-slate-700 dark:border-emerald-400/70 dark:text-emerald-200">
            RUN
          </div>
        </div>
      </article>

      <article className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_0_30px_rgba(250,204,21,0.12)] dark:ring-slate-700/50">
        <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Most Trained</p>
        <p className="mt-2 text-lg font-semibold text-slate-900 dark:text-yellow-200">
          {mostTrainedExercise ? mostTrainedExercise.name : "No sessions yet"}
        </p>
        {mostTrainedExercise ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">{mostTrainedExercise.sessionCount} sessions</p>
        ) : null}
      </article>
    </div>
  );
}
