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
import { chartTheme, formatMonthLabel } from "@/components/charts/chart-theme";

type MonthlySessionsChartProps = {
  data: Array<{
    month: string;
    sessionCount: number;
  }>;
};

export function MonthlySessionsChart({ data }: MonthlySessionsChartProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return (
      <section className="app-panel p-5">
        <p className="page-eyebrow">Consistency</p>
        <h2 className="mt-1 text-lg font-bold text-slate-950 dark:text-white">Monthly sessions</h2>
        <div className="mt-4 h-64 w-full" />
      </section>
    );
  }

  return (
    <section className="app-panel p-5">
      <p className="page-eyebrow">Consistency</p>
      <h2 className="mt-1 text-lg font-bold text-slate-950 dark:text-white">Monthly sessions</h2>
      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
            <XAxis
              dataKey="month"
              tickFormatter={formatMonthLabel}
              tick={{ fill: chartTheme.axis, fontSize: 12 }}
              axisLine={{ stroke: chartTheme.grid }}
              tickLine={{ stroke: chartTheme.grid }}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: chartTheme.axis, fontSize: 12 }}
              axisLine={{ stroke: chartTheme.grid }}
              tickLine={{ stroke: chartTheme.grid }}
            />
            <Tooltip
              cursor={{ stroke: chartTheme.sessions, strokeWidth: 1 }}
              contentStyle={{
                backgroundColor: chartTheme.tooltipBackground,
                border: "1px solid rgba(148,163,184,0.25)",
                borderRadius: "12px",
                color: chartTheme.tooltipText
              }}
              formatter={(value) => [Number(value), "Sessions"]}
              labelFormatter={(label) => formatMonthLabel(String(label))}
            />
            <Line
              type="monotone"
              dataKey="sessionCount"
              stroke={chartTheme.sessions}
              strokeWidth={2}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
