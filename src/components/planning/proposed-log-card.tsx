"use client";

import { useState, useTransition } from "react";
import { confirmPlanningLogAction } from "@/app/actions/planning-log-actions";
import { PendingLink } from "@/components/navigation/pending-link";
import {
  formatDuration,
  formatPace,
  metersToKm,
  paceSecPerKm,
  RUN_TYPE_LABELS
} from "@/lib/metrics/run-format";
import type { ProposedLog } from "@/server/planning/plan-log-parse";

type ProposedLogCardProps = {
  log: ProposedLog;
  onResolved: (outcome: { status: "logged"; href: string; summary: string } | { status: "cancelled" }) => void;
};

export function ProposedLogCard({ log, onResolved }: ProposedLogCardProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [doneHref, setDoneHref] = useState<string | null>(null);

  function handleConfirm() {
    setError(null);
    startTransition(async () => {
      const result = await confirmPlanningLogAction({ log });
      if (!result.ok) {
        setError(result.error.message);
        return;
      }
      setDoneHref(result.data.href);
      onResolved({
        status: "logged",
        href: result.data.href,
        summary:
          result.data.kind === "strength"
            ? `Logged strength session.`
            : `Logged run.`
      });
    });
  }

  if (doneHref) {
    return (
      <div className="mt-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
        Saved.{" "}
        <PendingLink href={doneHref} className="font-semibold underline">
          View log
        </PendingLink>
      </div>
    );
  }

  const cannotConfirm = log.kind === "strength" && (log.exerciseId == null || log.matchConfidence === "none");

  return (
    <div className="mt-3 rounded-xl border border-blue-200 bg-white p-3 text-sm dark:border-cyan-500/30 dark:bg-slate-900/60">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-blue-600 dark:text-cyan-300">
        Proposed log — confirm to save
      </p>

      {log.kind === "strength" ? (
        <div className="mt-2 space-y-1 text-slate-800 dark:text-slate-200">
          <p className="font-semibold">
            {log.exerciseName} · {log.date}
          </p>
          <ul className="space-y-0.5 text-xs text-slate-600 dark:text-slate-400">
            {log.sets.map((s, i) => (
              <li key={i}>
                Set {i + 1}: {s.reps} reps{" "}
                {s.weight == null ? "(bodyweight)" : `@ ${s.weight} ${s.weightUnit}`}
              </li>
            ))}
          </ul>
          {log.comment ? <p className="text-xs text-slate-500">{log.comment}</p> : null}
          {cannotConfirm ? (
            <p className="text-xs text-amber-700 dark:text-amber-300">
              No matching exercise in your catalog. Create “{log.exerciseName}” under Exercises first.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="mt-2 space-y-1 text-slate-800 dark:text-slate-200">
          <p className="font-semibold">
            {RUN_TYPE_LABELS[log.runType]} · {log.date}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {metersToKm(log.distanceM)} km · {formatDuration(log.durationSec)} ·{" "}
            {formatPace(paceSecPerKm(log.durationSec, log.distanceM))}
            {log.avgHr != null ? ` · avg HR ${log.avgHr}` : ""}
          </p>
          {log.splits.length > 0 ? (
            <ul className="mt-1 max-h-28 space-y-0.5 overflow-y-auto text-xs text-slate-600 dark:text-slate-400">
              {log.splits.map((s, i) => (
                <li key={i}>
                  Km {i + 1}: {formatPace(paceSecPerKm(s.durationSec, s.distanceM))}
                  {s.distanceM !== 1000 ? ` (${metersToKm(s.distanceM)} km)` : ""}
                </li>
              ))}
            </ul>
          ) : null}
          {log.notes ? <p className="text-xs text-slate-500">{log.notes}</p> : null}
        </div>
      )}

      {error ? <p className="mt-2 text-xs text-rose-600 dark:text-rose-300">{error}</p> : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isPending || cannotConfirm}
          onClick={handleConfirm}
          className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-40"
        >
          {isPending ? "Saving…" : "Confirm & save"}
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => onResolved({ status: "cancelled" })}
          className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
