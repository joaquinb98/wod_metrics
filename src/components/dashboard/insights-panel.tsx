import { PendingLink } from "@/components/navigation/pending-link";
import { ArrowRightIcon, SparklesIcon } from "@/components/ui/app-icons";
import type { InsightCard, InsightTone } from "@/server/insights/types";

type InsightsPanelProps = {
  insights: InsightCard[];
  unavailable?: boolean;
};

const TONE_STYLES: Record<
  InsightTone,
  { accent: string; badge: string; label: string }
> = {
  celebrate: {
    accent: "from-emerald-500/15 to-transparent",
    badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    label: "Momentum"
  },
  encourage: {
    accent: "from-blue-500/15 to-transparent",
    badge: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
    label: "Keep going"
  },
  suggest: {
    accent: "from-cyan-400/15 to-transparent",
    badge: "bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300",
    label: "Idea"
  },
  warn: {
    accent: "from-amber-400/20 to-transparent",
    badge: "bg-amber-50 text-amber-800 dark:bg-amber-500/10 dark:text-amber-300",
    label: "Watch"
  }
};

export function InsightsPanel({ insights, unavailable = false }: InsightsPanelProps) {
  if (unavailable) {
    return (
      <section className="app-panel px-5 py-4">
        <div className="flex items-center gap-2 text-slate-500">
          <SparklesIcon className="h-4 w-4" />
          <p className="text-sm">Insights unavailable right now.</p>
        </div>
      </section>
    );
  }

  if (insights.length === 0) {
    return null;
  }

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3 px-0.5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            AI insights
          </p>
          <h2 className="mt-1 text-lg font-bold tracking-tight text-slate-950 dark:text-white">
            Today&apos;s coaching brief
          </h2>
        </div>
        <PendingLink
          href="/planning"
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-500 dark:text-cyan-300"
        >
          Ask AI Coach
          <ArrowRightIcon className="h-3.5 w-3.5" />
        </PendingLink>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {insights.map((insight) => {
          const tone = TONE_STYLES[insight.tone] ?? TONE_STYLES.suggest;
          return (
            <article
              key={insight.id}
              className="app-panel relative overflow-hidden p-4"
            >
              <div className={`absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l ${tone.accent}`} />
              <div className="relative space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-950 dark:text-white">{insight.title}</h3>
                  <span className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${tone.badge}`}>
                    {tone.label}
                  </span>
                </div>
                <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{insight.body}</p>
                {insight.ctaHref ? (
                  <PendingLink
                    href={insight.ctaHref}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-500 dark:text-cyan-300"
                  >
                    {insight.ctaLabel ?? "Open"}
                    <ArrowRightIcon className="h-3.5 w-3.5" />
                  </PendingLink>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
