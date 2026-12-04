import { ExercisesTrainedDonut } from "@/components/charts/exercises-trained-donut";
import { MonthlySessionsChart } from "@/components/charts/monthly-sessions-chart";
import { MonthlyVolumeChart } from "@/components/charts/monthly-volume-chart";
import { DashboardEmptyState } from "@/components/dashboard/empty-state";
import { InactiveExercises } from "@/components/dashboard/inactive-exercises";
import { InsightsPanel } from "@/components/dashboard/insights-panel";
import { LatestPrList } from "@/components/dashboard/latest-pr-list";
import { RunningSummaryCard } from "@/components/dashboard/running-summary-card";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { TodaysWodCard } from "@/components/dashboard/todays-wod-card";
import { TrainingCalendarHeatmap } from "@/components/dashboard/training-calendar-heatmap";
import { PendingLink } from "@/components/navigation/pending-link";
import { ArrowRightIcon, PlusIcon, SparklesIcon } from "@/components/ui/app-icons";
import { requireApprovedUserId } from "@/lib/auth/session";
import { getDashboardInsightFeed } from "@/server/insights/generate-insight-feed";
import type { InsightCard } from "@/server/insights/types";
import { getDashboardData } from "@/server/queries/dashboard-query";
import { listRunSessions, listRunsInDateRange } from "@/server/repositories/run-repo";
import type { DbRow } from "@/types/database";

function startOfMonthIso(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function todayIso(d = new Date()) {
  return d.toISOString().slice(0, 10);
}

export default async function DashboardPage() {
  const userId = await requireApprovedUserId();
  let data: Awaited<ReturnType<typeof getDashboardData>> | null = null;
  let warning: string | null = null;
  let runsThisMonth: DbRow<"run_session">[] = [];
  let latestRun: DbRow<"run_session"> | null = null;
  let insights: InsightCard[] = [];
  let insightsUnavailable = false;

  try {
    data = await getDashboardData(userId);
  } catch (error) {
    warning = error instanceof Error ? error.message : "Unable to load dashboard.";
  }

  try {
    runsThisMonth = await listRunsInDateRange(userId, startOfMonthIso(), todayIso());
    const recent = await listRunSessions(userId, 1);
    latestRun = recent[0] ?? null;
  } catch {
    // Running tables may not be migrated yet; keep dashboard usable.
  }

  try {
    const feed = await getDashboardInsightFeed(userId, data);
    insights = feed.insights;
    insightsUnavailable = feed.unavailable;
  } catch {
    insightsUnavailable = true;
  }

  const hasAnySessions =
    (data?.trainingCalendar.length ?? 0) > 0 || (data?.monthlySessions.some((entry) => entry.sessionCount > 0) ?? false);

  return (
    <div className="space-y-6">
      <section className="app-panel relative overflow-hidden px-5 py-6 sm:px-7 sm:py-8">
        <div className="absolute inset-y-0 right-0 hidden w-2/5 bg-gradient-to-l from-blue-500/10 to-transparent sm:block" />
        <div className="absolute -right-20 -top-32 h-72 w-72 rounded-full border-[40px] border-cyan-400/[0.05]" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="page-eyebrow">Performance overview</p>
            <h1 className="page-title mt-2">Train with purpose.</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400">
              Track your workload, spot momentum, and make every session count.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PendingLink
              href="/planning"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white/70 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-600 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-cyan-400/40 dark:hover:text-cyan-300"
            >
              <SparklesIcon className="h-4 w-4" />
              Ask AI Coach
            </PendingLink>
            <PendingLink
              href="/sessions/new"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
            >
              <PlusIcon className="h-4 w-4" />
              Log workout
              <ArrowRightIcon className="h-4 w-4" />
            </PendingLink>
          </div>
        </div>
      </section>

      {warning ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          Data is unavailable right now: {warning}
        </p>
      ) : null}

      {!warning && !hasAnySessions ? <DashboardEmptyState /> : null}

      <InsightsPanel insights={insights} unavailable={insightsUnavailable} />

      <RunningSummaryCard runsThisMonth={runsThisMonth} latestRun={latestRun} />

      {hasAnySessions ? (
        <>
          <SummaryCards
            totalMonthlyVolume={data?.totalMonthlyVolume ?? 0}
            sessionsThisMonth={data?.sessionsThisMonth ?? 0}
            mostTrainedExercise={data?.mostTrainedExercise ?? null}
          />

          <div className="grid gap-4 xl:grid-cols-2">
            <MonthlyVolumeChart data={data?.monthlyVolume ?? []} />
            <MonthlySessionsChart data={data?.monthlySessions ?? []} />
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)]">
            <ExercisesTrainedDonut segments={data?.exercisesTrainedSegments ?? []} />
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
              <LatestPrList items={data?.latestPrs ?? []} />
              <InactiveExercises items={data?.inactiveExercises ?? []} />
            </div>
          </div>

          <TodaysWodCard exercises={data?.exercises ?? []} />

          <TrainingCalendarHeatmap days={data?.trainingCalendar ?? []} />
        </>
      ) : (
        <TodaysWodCard exercises={data?.exercises ?? []} />
      )}
    </div>
  );
}
