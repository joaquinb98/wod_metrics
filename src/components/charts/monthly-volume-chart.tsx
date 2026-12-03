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
      <section className="app-panel p-5">
        <p className="page-eyebrow">Work capacity</p>
        <h2 className="mt-1 text-lg font-bold text-slate-950 dark:text-white">Monthly volume</h2>
        <div className="mt-4 h-64 w-full" />
      </section>
    );
  }

  return (
    <section className="app-panel p-5">
      <p className="page-eyebrow">Work capacity</p>
      <h2 className="mt-1 text-lg font-bold text-slate-950 dark:text-white">Monthly volume</h2>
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
