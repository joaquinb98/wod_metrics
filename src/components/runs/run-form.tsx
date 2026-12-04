"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createRunAction, updateRunAction } from "@/app/actions/run-actions";
import {
  formatDuration,
  formatPace,
  kmToMeters,
  metersToKm,
  paceSecPerKm,
  parseDurationToSec
} from "@/lib/metrics/run-format";
import type { DbRow, RunType } from "@/types/database";

type SplitRow = {
  distanceKm: string;
  duration: string;
  avgHr: string;
};

type RunFormProps = {
  mode: "create" | "edit";
  initial?: DbRow<"run_session"> & { splits: DbRow<"run_split">[] };
};

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function emptySplit(): SplitRow {
  return { distanceKm: "1", duration: "", avgHr: "" };
}

function splitsFromInitial(splits: DbRow<"run_split">[]): SplitRow[] {
  return splits.map((s) => ({
    distanceKm: String(metersToKm(s.distance_m)),
    duration: formatDuration(s.duration_sec),
    avgHr: s.avg_hr == null ? "" : String(s.avg_hr)
  }));
}

export function RunForm({ mode, initial }: RunFormProps) {
  const router = useRouter();
  const [date, setDate] = useState(initial?.date ?? todayIsoDate());
  const [runType, setRunType] = useState<RunType>(initial?.run_type ?? "outdoor");
  const [distanceKm, setDistanceKm] = useState(
    initial ? String(metersToKm(initial.distance_m)) : ""
  );
  const [duration, setDuration] = useState(initial ? formatDuration(initial.duration_sec) : "");
  const [avgHr, setAvgHr] = useState(initial?.avg_hr == null ? "" : String(initial.avg_hr));
  const [maxHr, setMaxHr] = useState(initial?.max_hr == null ? "" : String(initial.max_hr));
  const [elevGainM, setElevGainM] = useState(
    initial?.elev_gain_m == null ? "" : String(initial.elev_gain_m)
  );
  const [calories, setCalories] = useState(initial?.calories == null ? "" : String(initial.calories));
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [includeSplits, setIncludeSplits] = useState((initial?.splits.length ?? 0) > 0);
  const [splits, setSplits] = useState<SplitRow[]>(
    initial?.splits.length ? splitsFromInitial(initial.splits) : [emptySplit()]
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const pacePreview = useMemo(() => {
    const km = Number(distanceKm);
    const sec = parseDurationToSec(duration);
    if (!km || !sec) return "—";
    return formatPace(paceSecPerKm(sec, kmToMeters(km)));
  }, [distanceKm, duration]);

  function updateSplit(index: number, patch: Partial<SplitRow>) {
    setSplits((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    const distance = Number(distanceKm);
    const durationSec = parseDurationToSec(duration);
    if (!Number.isFinite(distance) || distance <= 0) {
      setFeedback("Enter a valid distance in km.");
      return;
    }
    if (durationSec == null) {
      setFeedback("Enter duration as mm:ss or h:mm:ss (e.g. 42:18).");
      return;
    }

    const optionalInt = (raw: string) => {
      if (raw.trim() === "") return null;
      const n = Number(raw);
      return Number.isFinite(n) ? Math.round(n) : NaN;
    };
    const optionalFloat = (raw: string) => {
      if (raw.trim() === "") return null;
      const n = Number(raw);
      return Number.isFinite(n) ? n : NaN;
    };

    const avgHrVal = optionalInt(avgHr);
    const maxHrVal = optionalInt(maxHr);
    const elevVal = optionalFloat(elevGainM);
    const calVal = optionalInt(calories);

    if ([avgHrVal, maxHrVal, elevVal, calVal].some((v) => Number.isNaN(v))) {
      setFeedback("Check optional number fields (HR, elevation, calories).");
      return;
    }

    let splitPayload: Array<{ distanceM: number; durationSec: number; avgHr: number | null }> = [];
    if (includeSplits) {
      for (const row of splits) {
        const dKm = Number(row.distanceKm);
        const dSec = parseDurationToSec(row.duration);
        const hr = optionalInt(row.avgHr);
        if (!Number.isFinite(dKm) || dKm <= 0 || dSec == null || Number.isNaN(hr)) {
          setFeedback("Each split needs distance (km), duration (mm:ss), and optional HR.");
          return;
        }
        splitPayload.push({
          distanceM: kmToMeters(dKm),
          durationSec: dSec,
          avgHr: hr
        });
      }
    }

    const body = {
      date,
      runType,
      distanceM: kmToMeters(distance),
      durationSec,
      elevGainM: elevVal,
      avgHr: avgHrVal,
      maxHr: maxHrVal,
      calories: calVal,
      notes: notes.trim() === "" ? null : notes.trim(),
      splits: includeSplits ? splitPayload : []
    };

    startTransition(async () => {
      const result =
        mode === "create"
          ? await createRunAction(body)
          : await updateRunAction({ runId: initial!.id, ...body });

      if (!result.ok) {
        setFeedback(result.error.message);
        return;
      }

      router.push(`/runs/${result.data.runId}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-white/[0.025] sm:grid-cols-3">
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Date</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          />
        </label>
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Type</span>
          <select
            value={runType}
            onChange={(e) => setRunType(e.target.value as RunType)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          >
            <option value="outdoor">Outdoor run</option>
            <option value="indoor">Indoor / treadmill</option>
            <option value="intervals">Intervals</option>
          </select>
        </label>
        <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 px-3 py-2 dark:border-slate-600 dark:bg-slate-900/40">
          <p className="text-xs text-slate-500">Avg pace (auto)</p>
          <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">{pacePreview}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Distance (km)</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            value={distanceKm}
            onChange={(e) => setDistanceKm(e.target.value)}
            required
            placeholder="8.24"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          />
        </label>
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">
            Duration (mm:ss or h:mm:ss)
          </span>
          <input
            type="text"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            required
            placeholder="42:18"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Avg HR (bpm)</span>
          <input
            type="number"
            inputMode="numeric"
            value={avgHr}
            onChange={(e) => setAvgHr(e.target.value)}
            placeholder="152"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          />
        </label>
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Max HR (bpm)</span>
          <input
            type="number"
            inputMode="numeric"
            value={maxHr}
            onChange={(e) => setMaxHr(e.target.value)}
            placeholder="171"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          />
        </label>
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Elev gain (m)</span>
          <input
            type="number"
            inputMode="decimal"
            value={elevGainM}
            onChange={(e) => setElevGainM(e.target.value)}
            placeholder="46"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          />
        </label>
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Calories</span>
          <input
            type="number"
            inputMode="numeric"
            value={calories}
            onChange={(e) => setCalories(e.target.value)}
            placeholder="612"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Notes</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Easy aerobic · Yas Marina loop"
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
        />
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setIncludeSplits((v) => !v)}
          className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
            includeSplits
              ? "bg-blue-600 text-white"
              : "border border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          {includeSplits ? "Splits: on" : "Add km splits"}
        </button>
        <p className="text-xs text-slate-500">Optional — copy pace / HR per km from Apple Watch</p>
      </div>

      {includeSplits ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/50">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Km splits</h3>
            <button
              type="button"
              onClick={() => setSplits((prev) => [...prev, emptySplit()])}
              className="text-sm font-medium text-blue-600 hover:text-blue-500 dark:text-cyan-300"
            >
              Add split
            </button>
          </div>
          <div className="space-y-2">
            {splits.map((row, index) => (
              <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                <label>
                  <span className="mb-1 block text-xs text-slate-500">Km {index + 1} distance</span>
                  <input
                    type="number"
                    step="0.01"
                    value={row.distanceKm}
                    onChange={(e) => updateSplit(index, { distanceKm: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
                  />
                </label>
                <label>
                  <span className="mb-1 block text-xs text-slate-500">Pace time (mm:ss)</span>
                  <input
                    type="text"
                    value={row.duration}
                    onChange={(e) => updateSplit(index, { duration: e.target.value })}
                    placeholder="5:08"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
                  />
                </label>
                <label>
                  <span className="mb-1 block text-xs text-slate-500">Avg HR</span>
                  <input
                    type="number"
                    value={row.avgHr}
                    onChange={(e) => updateSplit(index, { avgHr: e.target.value })}
                    placeholder="152"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
                  />
                </label>
                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={splits.length <= 1}
                    onClick={() => setSplits((prev) => prev.filter((_, i) => i !== index))}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-600 disabled:opacity-40 dark:border-slate-600 dark:text-slate-300"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {feedback ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {feedback}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:opacity-50"
        >
          {isPending ? "Saving…" : mode === "create" ? "Save run" : "Update run"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
