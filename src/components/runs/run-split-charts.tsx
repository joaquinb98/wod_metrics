"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { chartTheme } from "@/components/charts/chart-theme";
import { formatDuration, type RunSplitChartPoint } from "@/lib/metrics/run-format";

type RunSplitChartsProps = {
  points: RunSplitChartPoint[];
};

export function RunSplitCharts({ points }: RunSplitChartsProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const paceData = points.filter((p) => p.paceMin != null);
  const hrData = points.filter((p) => p.hr != null);

  if (!isMounted) {
    return <div className="grid gap-4 xl:grid-cols-2">{paceData.length || hrData.length ? <div className="h-56" /> : null}</div>;
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {paceData.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/50">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Pace by split (min/km)</h3>
          <div className="mt-3 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={paceData}>
                <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fill: chartTheme.axis, fontSize: 11 }} />
                <YAxis
                  domain={["auto", "auto"]}
                  tick={{ fill: chartTheme.axis, fontSize: 11 }}
                  tickFormatter={(v: number) => formatDuration(v * 60)}
                />
                <Tooltip
                  formatter={(value) => [
                    typeof value === "number" ? formatDuration(value * 60) + " /km" : "—",
                    "Pace"
                  ]}
                  contentStyle={{
                    background: chartTheme.tooltipBackground,
                    border: "1px solid rgba(148, 163, 184, 0.25)",
                    borderRadius: 12,
                    color: chartTheme.tooltipText
                  }}
                />
                <Line type="monotone" dataKey="paceMin" stroke={chartTheme.volume} strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      ) : null}

      {hrData.length > 0 ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/50">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Heart rate by split (bpm)</h3>
          <div className="mt-3 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hrData}>
                <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
                <XAxis dataKey="label" tick={{ fill: chartTheme.axis, fontSize: 11 }} />
                <YAxis domain={["auto", "auto"]} tick={{ fill: chartTheme.axis, fontSize: 11 }} />
                <Tooltip
                  formatter={(value) => [`${value ?? "—"} bpm`, "HR"]}
                  contentStyle={{
                    background: chartTheme.tooltipBackground,
                    border: "1px solid rgba(148, 163, 184, 0.25)",
                    borderRadius: 12,
                    color: chartTheme.tooltipText
                  }}
                />
                <Line type="monotone" dataKey="hr" stroke={chartTheme.secondary} strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      ) : null}
    </div>
  );
}
