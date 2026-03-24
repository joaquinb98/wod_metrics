"use client";

import { useEffect, useState } from "react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { chartTheme } from "@/components/charts/chart-theme";
import { formatDateDdMmYyyy } from "@/lib/ui/date-format";
import type { ExerciseProgressPoint } from "@/server/queries/exercise-progress-query";

type ExerciseProgressChartProps = {
  points: ExerciseProgressPoint[];
};

function formatDateLabel(value: string): string {
  return formatDateDdMmYyyy(value);
}

function formatYAxisKg(value: number): string {
  return `${Number(value).toFixed(0)} kg`;
}

export function ExerciseProgressChart({ points }: ExerciseProgressChartProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<ExerciseProgressPoint | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (points.length === 0) {
    return (
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Exercise Progress</h2>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          No weighted sessions available yet to render a 1RM trend.
        </p>
      </section>
    );
  }

  if (!isMounted) {
    return (
      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Exercise Progress</h2>
        <div className="mt-4 h-72 w-full" />
      </section>
    );
  }

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Exercise Progress</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Daily max 1RM trend in kg. Hover or click a marker to inspect reps and weights.
      </p>
      <div className="mt-4 h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points}>
            <CartesianGrid stroke={chartTheme.grid} strokeDasharray="3 3" />
            <XAxis
              dataKey="date"
              tickFormatter={formatDateLabel}
              tick={{ fill: chartTheme.axis, fontSize: 12 }}
              axisLine={{ stroke: chartTheme.grid }}
              tickLine={{ stroke: chartTheme.grid }}
            />
            <YAxis
              tickFormatter={formatYAxisKg}
              tick={{ fill: chartTheme.axis, fontSize: 12 }}
              axisLine={{ stroke: chartTheme.grid }}
              tickLine={{ stroke: chartTheme.grid }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: chartTheme.tooltipBackground,
                border: "none",
                color: chartTheme.tooltipText
              }}
              formatter={(value, name) => [
                `${Number(value).toFixed(2)} kg`,
                name === "dailyMax1RmKg" ? "Daily max 1RM" : name
              ]}
              labelFormatter={(label) => formatDateLabel(String(label))}
            />
            <Line
              type="monotone"
              dataKey="dailyMax1RmKg"
              stroke={chartTheme.sessions}
              strokeWidth={2}
              dot={(dotProps) => (
                <circle
                  cx={dotProps.cx}
                  cy={dotProps.cy}
                  r={selectedPoint?.sessionId === dotProps.payload?.sessionId ? 5 : 3}
                  fill={selectedPoint?.sessionId === dotProps.payload?.sessionId ? "#dc2626" : chartTheme.sessions}
                  style={{ cursor: "pointer" }}
                  onClick={() => {
                    setSelectedPoint(dotProps.payload as ExerciseProgressPoint);
                  }}
                />
              )}
              activeDot={{ r: 5, fill: "#dc2626", stroke: "#dc2626" }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {selectedPoint ? (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {formatDateDdMmYyyy(selectedPoint.date)} - Daily max 1RM: {selectedPoint.dailyMax1RmKg.toFixed(2)} kg
            </p>
            <button
              type="button"
              onClick={() => setSelectedPoint(null)}
              className="rounded-xl border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              Close
            </button>
          </div>
          <ul className="mt-2 space-y-1">
            {selectedPoint.setDetails.map((setEntry, index) => (
              <li key={`${selectedPoint.sessionId}-set-${index}`} className="text-sm text-slate-700 dark:text-slate-300">
                Set {index + 1}: {setEntry.reps} reps{" "}
                {setEntry.weight === null ? "(bodyweight)" : `x ${setEntry.weight} ${setEntry.weightUnit}`}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
