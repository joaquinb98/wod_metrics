"use client";

import { useEffect, useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { chartTheme } from "@/components/charts/chart-theme";
import type { ExercisesTrainedSegment } from "@/server/queries/dashboard-query";

type ExercisesTrainedDonutProps = {
  segments: ExercisesTrainedSegment[];
};

function formatPct(value: number) {
  return `${value.toFixed(1)}%`;
}

export function ExercisesTrainedDonut({ segments }: ExercisesTrainedDonutProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(true);

  useEffect(() => {
    setIsMounted(true);

    const updateTheme = () => {
      setIsDarkMode(document.documentElement.classList.contains("dark"));
    };

    updateTheme();

    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      observer.disconnect();
    };
  }, []);

  const chartData = useMemo(
    () =>
      segments.map((segment, index) => ({
        ...segment,
        fill: chartTheme.exerciseSegments[index % chartTheme.exerciseSegments.length]
      })),
    [segments]
  );

  if (segments.length === 0) {
    return (
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Exercises Trained</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">No session data yet to render exercise distribution.</p>
      </section>
    );
  }

  if (!isMounted) {
    return (
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Exercises Trained</h2>
        <div className="mt-4 h-72 w-full" />
      </section>
    );
  }

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Exercises Trained</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Session share by exercise across all logged sessions.</p>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={chartData} dataKey="sessionCount" nameKey="exerciseName" innerRadius={72} outerRadius={104} paddingAngle={2}>
                {chartData.map((entry) => (
                  <Cell key={entry.exerciseId} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: isDarkMode ? chartTheme.tooltipBackground : "#ffffff",
                  border: isDarkMode ? "1px solid rgba(148,163,184,0.25)" : "1px solid rgba(15,23,42,0.18)",
                  borderRadius: "12px",
                  color: isDarkMode ? chartTheme.tooltipText : "#0f172a"
                }}
                labelStyle={{ color: isDarkMode ? "#e2e8f0" : "#0f172a" }}
                itemStyle={{ color: isDarkMode ? "#e2e8f0" : "#0f172a" }}
                formatter={(value, _, payload) => {
                  const segment = payload?.payload as ExercisesTrainedSegment | undefined;
                  const sessions = Number(value);
                  const label = segment?.exerciseName ?? "Exercise";
                  const suffix = sessions === 1 ? "session" : "sessions";
                  return [`${sessions} ${suffix} (${segment ? formatPct(segment.sharePct) : "0.0%"})`, label];
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <ul className="space-y-2">
          {chartData.map((segment) => (
            <li key={segment.exerciseId} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: segment.fill }} />
                {segment.exerciseName}
              </span>
              <span className="text-slate-500 dark:text-slate-400">{formatPct(segment.sharePct)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
