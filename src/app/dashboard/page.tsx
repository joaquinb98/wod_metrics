import { ExercisesTrainedDonut } from "@/components/charts/exercises-trained-donut";
import { MonthlySessionsChart } from "@/components/charts/monthly-sessions-chart";
import { MonthlyVolumeChart } from "@/components/charts/monthly-volume-chart";
import { DashboardEmptyState } from "@/components/dashboard/empty-state";
import { InactiveExercises } from "@/components/dashboard/inactive-exercises";
import { LatestPrList } from "@/components/dashboard/latest-pr-list";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { TrainingCalendarHeatmap } from "@/components/dashboard/training-calendar-heatmap";
import { requireApprovedUserId } from "@/lib/auth/session";
import { getDashboardData } from "@/server/queries/dashboard-query";

export default async function DashboardPage() {
  const userId = await requireApprovedUserId();
  let data: Awaited<ReturnType<typeof getDashboardData>> | null = null;
  let warning: string | null = null;

  try {
    data = await getDashboardData(userId);
  } catch (error) {
    warning = error instanceof Error ? error.message : "Unable to load dashboard.";
  }

  const hasAnySessions =
    (data?.trainingCalendar.length ?? 0) > 0 || (data?.monthlySessions.some((entry) => entry.sessionCount > 0) ?? false);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Dashboard</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">Training summary from live database aggregates.</p>
      </section>

      {warning ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          Data is unavailable right now: {warning}
        </p>
      ) : null}

      {!warning && !hasAnySessions ? <DashboardEmptyState /> : null}

      {hasAnySessions ? (
        <>
          <SummaryCards
            totalMonthlyVolume={data?.totalMonthlyVolume ?? 0}
            sessionsThisMonth={data?.sessionsThisMonth ?? 0}
            mostTrainedExercise={data?.mostTrainedExercise ?? null}
          />

          <div className="grid gap-4 lg:grid-cols-2">
            <MonthlyVolumeChart data={data?.monthlyVolume ?? []} />
            <MonthlySessionsChart data={data?.monthlySessions ?? []} />
          </div>

          <ExercisesTrainedDonut segments={data?.exercisesTrainedSegments ?? []} />

          <div className="grid gap-4 lg:grid-cols-2">
            <LatestPrList items={data?.latestPrs ?? []} />
            <InactiveExercises items={data?.inactiveExercises ?? []} />
          </div>

          <TrainingCalendarHeatmap days={data?.trainingCalendar ?? []} />
        </>
      ) : null}
    </div>
  );
}
