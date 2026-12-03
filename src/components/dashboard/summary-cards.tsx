import { ActivityIcon, CalendarIcon, DumbbellIcon } from "@/components/ui/app-icons";

type SummaryCardsProps = {
  totalMonthlyVolume: number;
  sessionsThisMonth: number;
  mostTrainedExercise: { name: string; sessionCount: number } | null;
};

function formatNumber(value: number): string {
  return new Intl.NumberFormat("en", { maximumFractionDigits: 1, notation: value >= 10000 ? "compact" : "standard" }).format(value);
}

export function SummaryCards({ totalMonthlyVolume, sessionsThisMonth, mostTrainedExercise }: SummaryCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <article className="app-panel relative overflow-hidden p-5">
        <div className="absolute -right-7 -top-7 h-24 w-24 rounded-full bg-blue-500/10 blur-2xl" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Monthly volume</p>
            <p className="mt-3 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
              {formatNumber(totalMonthlyVolume)}
              <span className="ml-1.5 text-sm font-semibold text-slate-400">kg</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">Total load moved this month</p>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300">
            <ActivityIcon className="h-5 w-5" />
          </span>
        </div>
      </article>

      <article className="app-panel relative overflow-hidden p-5">
        <div className="absolute -right-7 -top-7 h-24 w-24 rounded-full bg-cyan-400/10 blur-2xl" />
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Training frequency</p>
            <p className="mt-3 text-3xl font-black tracking-tight text-slate-950 dark:text-white">
              {sessionsThisMonth}
              <span className="ml-1.5 text-sm font-semibold text-slate-400">sessions</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">Completed this month</p>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-400/10 dark:text-cyan-300">
            <CalendarIcon className="h-5 w-5" />
          </span>
        </div>
      </article>

      <article className="app-panel relative overflow-hidden p-5">
        <div className="absolute -right-7 -top-7 h-24 w-24 rounded-full bg-violet-400/10 blur-2xl" />
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">Top movement</p>
            <p className="mt-3 truncate text-xl font-black tracking-tight text-slate-950 dark:text-white">
              {mostTrainedExercise ? mostTrainedExercise.name : "No sessions yet"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {mostTrainedExercise ? `${mostTrainedExercise.sessionCount} logged sessions` : "Start logging to see insights"}
            </p>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300">
            <DumbbellIcon className="h-5 w-5" />
          </span>
        </div>
      </article>
    </div>
  );
}
