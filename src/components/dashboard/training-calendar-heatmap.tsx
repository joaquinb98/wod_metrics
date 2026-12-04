"use client";

import { PendingLink } from "@/components/navigation/pending-link";
import { useEffect, useMemo, useState } from "react";
import {
  formatDuration,
  formatPace,
  metersToKm,
  paceSecPerKm,
  RUN_TYPE_LABELS
} from "@/lib/metrics/run-format";
import { formatDateDdMmYyyy } from "@/lib/ui/date-format";
import type { TrainingCalendarDay } from "@/server/queries/dashboard-query";

type TrainingCalendarHeatmapProps = {
  days: TrainingCalendarDay[];
};

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toIsoDate(year: number, monthIndex: number, dayNumber: number) {
  const month = String(monthIndex + 1).padStart(2, "0");
  const day = String(dayNumber).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatVolume(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function formatWeight(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function getIntensityLevel(value: number, maxValue: number) {
  if (value <= 0 || maxValue <= 0) {
    return 0;
  }

  const normalized = value / maxValue;
  if (normalized <= 0.25) {
    return 1;
  }
  if (normalized <= 0.5) {
    return 2;
  }
  if (normalized <= 0.75) {
    return 3;
  }
  return 4;
}

function dayIntensity(entry: TrainingCalendarDay | undefined, maxVolume: number, maxRunDistanceM: number) {
  if (!entry) return 0;
  return Math.max(
    getIntensityLevel(entry.totalVolume, maxVolume),
    getIntensityLevel(entry.runDistanceM, maxRunDistanceM)
  );
}

function activityCount(entry: TrainingCalendarDay) {
  return entry.sessionCount + entry.runCount;
}

function intensityClass(level: number) {
  switch (level) {
    case 1:
      return "bg-blue-100 text-blue-900 ring-blue-200 dark:bg-blue-900/35 dark:text-blue-200 dark:ring-blue-800/70";
    case 2:
      return "bg-blue-200 text-blue-950 ring-blue-300 dark:bg-blue-800/45 dark:text-blue-100 dark:ring-blue-700/80";
    case 3:
      return "bg-blue-300 text-blue-950 ring-blue-400 dark:bg-blue-700/55 dark:text-blue-50 dark:ring-blue-600/90";
    case 4:
      return "bg-blue-500 text-white ring-blue-600 dark:bg-blue-500 dark:text-white dark:ring-blue-400";
    default:
      return "bg-slate-100 text-slate-500 ring-slate-200 dark:bg-slate-800/50 dark:text-slate-500 dark:ring-slate-700/60";
  }
}

export function TrainingCalendarHeatmap({ days }: TrainingCalendarHeatmapProps) {
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const year = visibleMonth.getFullYear();
  const monthIndex = visibleMonth.getMonth();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
  const monthLabelText = visibleMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const daysByDate = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);
  const monthEntries = Array.from(daysByDate.values()).filter((entry) => entry.date.startsWith(monthKey));
  const maxMonthVolume = monthEntries.reduce((max, entry) => Math.max(max, entry.totalVolume), 0);
  const maxMonthRunDistanceM = monthEntries.reduce((max, entry) => Math.max(max, entry.runDistanceM), 0);
  const selectedEntry = selectedDate ? daysByDate.get(selectedDate) ?? null : null;

  useEffect(() => {
    if (!selectedEntry) {
      return;
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedDate(null);
      }
    }

    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [selectedEntry]);

  function moveMonth(delta: number) {
    setVisibleMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));
    setSelectedDate(null);
  }

  function resetToCurrentMonth() {
    const now = new Date();
    setVisibleMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(null);
  }

  return (
    <section className="app-panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="page-eyebrow">Daily activity</p>
          <h2 className="mt-1 text-lg font-bold text-slate-950 dark:text-white">Training calendar</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {monthLabelText} · Intensity from gym volume or run distance.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Low</span>
            {[1, 2, 3, 4].map((level) => (
              <span key={level} className={`h-3 w-3 rounded-sm ring-1 ${intensityClass(level)}`} />
            ))}
            <span>High</span>
          </div>
          <button
            type="button"
            onClick={() => moveMonth(-1)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {"<<"}
          </button>
          <button
            type="button"
            onClick={resetToCurrentMonth}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => moveMonth(1)}
            className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {">>"}
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-2">
        {WEEKDAY_LABELS.map((label) => (
          <p key={label} className="text-center text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {label}
          </p>
        ))}

        {Array.from({ length: firstWeekday }).map((_, index) => (
          <div key={`offset-${index}`} className="h-16 rounded-lg" />
        ))}

        {Array.from({ length: daysInMonth }).map((_, index) => {
          const dayNumber = index + 1;
          const isoDate = toIsoDate(year, monthIndex, dayNumber);
          const entry = daysByDate.get(isoDate);
          const intensity = dayIntensity(entry, maxMonthVolume, maxMonthRunDistanceM);
          const className = `h-16 rounded-lg p-2 ring-1 transition ${intensityClass(intensity)} ${
            entry ? "hover:-translate-y-0.5 hover:shadow-sm" : ""
          }`;

          if (!entry) {
            return (
              <div key={isoDate} className={className}>
                <p className="text-xs font-semibold">{dayNumber}</p>
              </div>
            );
          }

          const activities = activityCount(entry);
          const summaryLine =
            entry.totalVolume > 0 && entry.runDistanceM > 0
              ? `${formatVolume(entry.totalVolume)} kg · ${metersToKm(entry.runDistanceM)} km`
              : entry.runDistanceM > 0
                ? `${metersToKm(entry.runDistanceM)} km`
                : `${formatVolume(entry.totalVolume)} kg`;

          return (
            <button key={isoDate} type="button" onClick={() => setSelectedDate(isoDate)} className={`${className} text-left`}>
              <p className="text-xs font-semibold">{dayNumber}</p>
              <p className="mt-1 text-[11px] leading-tight">{summaryLine}</p>
              <p className="text-[11px] leading-tight opacity-90">
                {activities} {activities === 1 ? "activity" : "activities"}
              </p>
            </button>
          );
        })}
      </div>

      {selectedEntry ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Activity for ${formatDateDdMmYyyy(selectedEntry.date)}`}
          onClick={() => setSelectedDate(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-lg ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Activity for {formatDateDdMmYyyy(selectedEntry.date)}
              </p>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="rounded-xl border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Close
              </button>
            </div>
            <ul className="max-h-[70vh] space-y-3 overflow-y-auto pr-1">
              {selectedEntry.sessions.map((session, index) => (
                <li key={session.sessionId}>
                  <PendingLink
                    href={`/exercises/${session.exerciseId}`}
                    className="block rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:hover:bg-slate-800/80"
                    contentAlign="start"
                    contentClassName="w-full"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {index + 1}. {session.exerciseName}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Reps: {session.totalReps} · Volume: {formatVolume(session.totalVolume)} kg
                    </p>
                    {session.comment ? (
                      <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{session.comment}</p>
                    ) : null}
                    <ul className="mt-2 space-y-1">
                      {session.sets.map((setEntry, setIndex) => (
                        <li key={`${session.sessionId}-set-${setIndex}`} className="text-xs text-slate-600 dark:text-slate-400">
                          Set {setIndex + 1}: {setEntry.reps} reps{" "}
                          {setEntry.weight === null ? "(bodyweight)" : `@ ${formatWeight(setEntry.weight)} ${setEntry.weightUnit}`}
                        </li>
                      ))}
                    </ul>
                  </PendingLink>
                </li>
              ))}
              {selectedEntry.runs.map((run, index) => (
                <li key={run.runId}>
                  <PendingLink
                    href={`/runs/${run.runId}`}
                    className="block rounded-xl border border-teal-200 bg-teal-50/70 p-3 transition hover:bg-teal-50 dark:border-teal-500/30 dark:bg-teal-500/10 dark:hover:bg-teal-500/15"
                    contentAlign="start"
                    contentClassName="w-full"
                  >
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {selectedEntry.sessions.length + index + 1}. {RUN_TYPE_LABELS[run.runType]}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {metersToKm(run.distanceM)} km · {formatDuration(run.durationSec)} ·{" "}
                      {formatPace(paceSecPerKm(run.durationSec, run.distanceM))}
                      {run.avgHr != null ? ` · HR ${run.avgHr}` : ""}
                    </p>
                    {run.notes ? (
                      <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{run.notes}</p>
                    ) : null}
                  </PendingLink>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}
