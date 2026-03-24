"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { chartTheme, formatMonthLabel } from "@/components/charts/chart-theme";

type MonthlyVolumeChartProps = {
  data: Array<{
    month: string;
    totalVolume: number;
  }>;
};

export function MonthlyVolumeChart({ data }: MonthlyVolumeChartProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return (
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Monthly Volume</h2>
        <div className="mt-4 h-64 w-full" />
      </section>
    );
  }

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Monthly Volume</h2>
      <div className="mt-4 h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
            <XAxis
              dataKey="month"
              tickFormatter={formatMonthLabel}
              tick={{ fill: chartTheme.axis, fontSize: 12 }}
              axisLine={{ stroke: chartTheme.grid }}
              tickLine={{ stroke: chartTheme.grid }}
            />
            <YAxis
              tick={{ fill: chartTheme.axis, fontSize: 12 }}
              axisLine={{ stroke: chartTheme.grid }}
              tickLine={{ stroke: chartTheme.grid }}
            />
            <Tooltip
              cursor={{ fill: "rgba(100,116,139,0.15)" }}
              contentStyle={{
                backgroundColor: chartTheme.tooltipBackground,
                border: "1px solid rgba(148,163,184,0.25)",
                borderRadius: "12px",
                color: chartTheme.tooltipText
              }}
              formatter={(value) => [Number(value).toFixed(2), "Volume"]}
              labelFormatter={(label) => formatMonthLabel(String(label))}
            />
            <Bar dataKey="totalVolume" fill={chartTheme.volume} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
