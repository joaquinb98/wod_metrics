"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createSessionAction } from "@/app/actions/session-create-action";
import { FormattedWod } from "@/components/vfuae/formatted-wod";
import { kgToLb } from "@/lib/metrics/barbell-plates";
import type { VfuaeWodEntry } from "@/lib/vfuae/parse-wod-page";
import type { DbRow } from "@/types/database";
import { ActivityIcon } from "@/components/ui/app-icons";

type VfuaeResponse = {
  programs: string[];
  locations: string[];
  dates: string[];
  entries: VfuaeWodEntry[];
  error?: string;
};

type AnalyzeRow = {
  llm: {
    exerciseMention: string;
    loadIntent: string;
    rawSnippet: string;
    prescribedReps?: number;
    prescribedWeight?: number;
    prescribedWeightUnit?: "kg" | "lb";
  };
  exercise: { id: string; name: string; category: string } | null;
  bestOneRmKg: number | null;
  suggestedKg: number | null;
  suggestedKgMax: number | null;
  note: string;
};

type MovementDraft = {
  key: string;
  exerciseId: string;
  reps: string;
  weight: string;
  weightUnit: "kg" | "lb";
  comment: string;
  detectedName: string;
};

type TodaysWodCardProps = {
  exercises: DbRow<"exercise">[];
};

const VFUAE_CACHE_KEY = "wod-metrics:vfuae-snapshot";
const VFUAE_CACHE_TTL_MS = 5 * 60 * 1000;

function localTodayDdMmYyyy() {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;
}

function ddMmYyyyToIso(value: string) {
  const [day, month, year] = value.split("/");
  return year && month && day ? `${year}-${month}-${day}` : new Date().toISOString().slice(0, 10);
}

function newMovement(
  exerciseId = "",
  weight = "",
  comment = "",
  reps = "1",
  detectedName = "",
  weightUnit: "kg" | "lb" = "kg"
): MovementDraft {
  return {
    key: crypto.randomUUID(),
    exerciseId,
    reps,
    weight,
    weightUnit,
    comment,
    detectedName
  };
}

function friendlyError(message: string) {
  if (message.includes("OPENAI_API_KEY") || message.includes("disabled")) {
    return "Load calculation is temporarily unavailable.";
  }
  return message;
}

function normalizedMovementText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function getVfuaeSnapshot(forceRefresh = false): Promise<VfuaeResponse> {
  if (!forceRefresh) {
    try {
      const cached = JSON.parse(sessionStorage.getItem(VFUAE_CACHE_KEY) ?? "null") as {
        cachedAt: number;
        data: VfuaeResponse;
      } | null;
      if (cached && Date.now() - cached.cachedAt < VFUAE_CACHE_TTL_MS && Array.isArray(cached.data.entries)) {
        return cached.data;
      }
    } catch {
      sessionStorage.removeItem(VFUAE_CACHE_KEY);
    }
  }

  const response = await fetch("/api/vfuae?all=1", { credentials: "include" });
  const data = (await response.json()) as VfuaeResponse;
  if (!response.ok) {
    throw new Error(data.error ?? response.statusText);
  }
  sessionStorage.setItem(VFUAE_CACHE_KEY, JSON.stringify({ cachedAt: Date.now(), data }));
  return data;
}

export function TodaysWodCard({ exercises }: TodaysWodCardProps) {
  const router = useRouter();
  const [options, setOptions] = useState<Pick<VfuaeResponse, "programs" | "locations" | "dates">>({
    programs: [],
    locations: [],
    dates: []
  });
  const [selectedProgram, setSelectedProgram] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [allEntries, setAllEntries] = useState<VfuaeWodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [preparingLog, setPreparingLog] = useState(false);
  const [analysis, setAnalysis] = useState<AnalyzeRow[] | null>(null);
  const [logging, setLogging] = useState(false);
  const [movements, setMovements] = useState<MovementDraft[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();

  const entry = useMemo(() => {
    if (!selectedLocation || !selectedDate) return null;
    const matches = allEntries.filter(
      (item) =>
        item.date === selectedDate &&
        item.location === selectedLocation &&
        (!selectedProgram || item.program === selectedProgram)
    );
    return matches.find((item) => item.program.toLowerCase() === "crossfit") ?? matches[0] ?? null;
  }, [allEntries, selectedDate, selectedLocation, selectedProgram]);

  const wodText = entry?.body ?? "";

  const loadOptionsAndDefault = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setLoadError(null);
    setAllEntries([]);
    setAnalysis(null);
    setLogging(false);
    setSaved(false);
    try {
      const nextOptions = await getVfuaeSnapshot(forceRefresh);
      setOptions({
        programs: nextOptions.programs,
        locations: nextOptions.locations,
        dates: nextOptions.dates
      });
      setAllEntries(nextOptions.entries ?? []);

      const location =
        nextOptions.locations.find((item) => item.toLowerCase().includes("yas marina")) ?? nextOptions.locations[0] ?? "";
      const today = localTodayDdMmYyyy();
      const date = nextOptions.dates.includes(today) ? today : (nextOptions.dates.at(-1) ?? "");

      setSelectedLocation(location);
      setSelectedDate(date);
      setSelectedProgram("");
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load VFUAE workouts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOptionsAndDefault();
  }, [loadOptionsAndDefault]);

  useEffect(() => {
    setLoadError(null);
    setAnalysis(null);
    setLogging(false);
    setSaved(false);
  }, [selectedDate, selectedLocation, selectedProgram]);

  async function requestAnalysis() {
    const response = await fetch("/api/vfuae/analyze", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wodText })
    });
    const json = (await response.json()) as { items?: AnalyzeRow[]; error?: string };
    if (!response.ok) {
      throw new Error(json.error ?? response.statusText);
    }
    const rows = json.items ?? [];
    setAnalysis(rows);
    return rows;
  }

  async function calculateLoads() {
    if (!wodText) return;
    setAnalyzing(true);
    setLoadError(null);
    try {
      await requestAnalysis();
    } catch (error) {
      setLoadError(friendlyError(error instanceof Error ? error.message : "Load calculation failed."));
    } finally {
      setAnalyzing(false);
    }
  }

  async function openLogForm() {
    if (!wodText) return;
    setPreparingLog(true);
    setLoadError(null);
    setSubmitError(null);
    let rows = analysis;

    if (rows === null) {
      try {
        rows = await requestAnalysis();
      } catch (error) {
        setLoadError(
          `${friendlyError(error instanceof Error ? error.message : "Automatic movement detection failed.")} You can still edit the detected catalog movements.`
        );
      }
    }

    let suggestedMovements =
      rows
        ?.filter((row) => row.exercise !== null)
        ?.filter((row, index, allRows) => {
          const key = row.exercise!.id;
          return allRows.findIndex((candidate) => candidate.exercise!.id === key) === index;
        })
        .map((row) => {
          const prescribedWeight = row.llm.prescribedWeight;
          const weight = prescribedWeight ?? row.suggestedKg;
          return newMovement(
            row.exercise!.id,
            weight == null ? "" : String(weight),
            row.llm.rawSnippet || row.note,
            String(row.llm.prescribedReps ?? 1),
            row.llm.exerciseMention,
            prescribedWeight != null ? (row.llm.prescribedWeightUnit ?? "kg") : "kg"
          );
        }) ?? [];

    if (suggestedMovements.length === 0) {
      const normalizedBody = normalizedMovementText(wodText);
      suggestedMovements = exercises
        .filter((exercise) => normalizedBody.includes(normalizedMovementText(exercise.name)))
        .map((exercise) => newMovement(exercise.id, "", "Detected from WOD text", "1", exercise.name));
    }

    setMovements(suggestedMovements);
    setLogging(true);
    setPreparingLog(false);
  }

  const validMovements = useMemo(
    () => movements.filter((movement) => movement.exerciseId && Number(movement.reps) > 0),
    [movements]
  );
  const loadAnalysis = useMemo(
    () =>
      analysis?.filter(
        (row) =>
          row.exercise !== null &&
          (row.suggestedKg != null ||
            row.llm.prescribedWeight != null ||
            ["percent_1rm", "percent_1rm_range", "implicit_heavy", "rpe", "fixed_load"].includes(row.llm.loadIntent))
      ) ?? null,
    [analysis]
  );

  function saveExercises() {
    if (!entry) return;
    if (validMovements.length === 0) {
      setSubmitError("No matched exercises are ready to save.");
      return;
    }
    setSubmitError(null);
    startTransition(async () => {
      const results = await Promise.all(
        validMovements.map(async (movement) => ({
          movement,
          result: await createSessionAction({
            exerciseId: movement.exerciseId,
            date: ddMmYyyyToIso(entry.date),
            comment: [`VFUAE · ${entry.program} · ${entry.location}`, movement.comment.trim()]
              .filter(Boolean)
              .join("\n"),
            sets: [
              {
                reps: Number(movement.reps),
                weight: movement.weight.trim() === "" ? null : Number(movement.weight),
                weightUnit: movement.weightUnit
              }
            ]
          })
        }))
      );
      const failed = results.filter(({ result }) => !result.ok);

      if (failed.length > 0) {
        const savedCount = results.length - failed.length;
        const firstError = failed[0].result.ok ? "" : failed[0].result.error.message;
        setMovements(failed.map(({ movement }) => movement));
        setSubmitError(`${savedCount} exercise${savedCount === 1 ? "" : "s"} saved; ${failed.length} failed. ${firstError}`);
        router.refresh();
        return;
      }

      setSaved(true);
      setLogging(false);
      router.refresh();
    });
  }

  return (
    <section className="app-panel overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/80 px-5 py-5 dark:border-white/[0.07] sm:px-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-400/10 dark:text-cyan-300">
            <ActivityIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="page-eyebrow">VFUAE training</p>
            <h2 className="mt-1 text-xl font-black tracking-tight text-slate-950 dark:text-white">
              {entry ? `${entry.program} · ${entry.location}` : "VFUAE WOD"}
            </h2>
            <p className="mt-1 text-sm text-slate-500">{entry?.date ?? selectedDate ?? localTodayDdMmYyyy()}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadOptionsAndDefault(true)}
          disabled={loading}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/[0.06]"
        >
          Refresh options
        </button>
      </div>

      <div className="p-5 sm:p-6">
        <div className="grid gap-3 md:grid-cols-3">
          <label>
            <span className="mb-1 block text-xs font-semibold text-slate-500">Program</span>
            <select
              value={selectedProgram}
              onChange={(event) => setSelectedProgram(event.target.value)}
              disabled={loading}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">Any program</option>
              {options.programs.map((program) => (
                <option key={program} value={program}>
                  {program}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-slate-500">Location</span>
            <select
              value={selectedLocation}
              onChange={(event) => setSelectedLocation(event.target.value)}
              disabled={loading}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">Select location</option>
              {options.locations.map((location) => (
                <option key={location} value={location}>
                  {location}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-1 block text-xs font-semibold text-slate-500">Date</span>
            <select
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              disabled={loading}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">Select date</option>
              {[...options.dates].reverse().map((date) => (
                <option key={date} value={date}>
                  {date}
                </option>
              ))}
            </select>
          </label>
        </div>

        {loading ? <p className="mt-4 text-sm text-slate-500">Loading workout…</p> : null}
        {!loading && !entry && !loadError ? (
          <p className="mt-4 text-sm text-slate-500">No VFUAE workout matches the selected filters.</p>
        ) : null}
        {loadError ? (
          <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/[0.08] dark:text-rose-300">
            {loadError}
          </p>
        ) : null}

        {entry ? (
          <div className="mt-5 border-t border-slate-200/80 pt-5 dark:border-white/[0.07]">
            <FormattedWod body={entry.body} />
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void calculateLoads()}
                disabled={analyzing}
                className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50 dark:border-blue-400/20 dark:bg-blue-500/10 dark:text-blue-300"
              >
                {analyzing ? "Calculating…" : "Calculate loads"}
              </button>
              <button
                type="button"
                onClick={() => void openLogForm()}
                disabled={preparingLog}
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:opacity-50"
              >
                {preparingLog ? "Preparing exercises…" : "Log exercises"}
              </button>
            </div>
          </div>
        ) : null}

        {loadAnalysis ? (
          <div className="mt-5 space-y-2 border-t border-slate-200/80 pt-5 dark:border-white/[0.07]">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Calculated loads</h3>
            {loadAnalysis.length === 0 ? <p className="text-sm text-slate-500">No prescribed loads were found.</p> : null}
            {loadAnalysis.map((row, index) => (
              <div key={`${row.llm.exerciseMention}-${index}`} className="rounded-xl bg-slate-50 p-3 dark:bg-white/[0.035]">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {row.exercise?.name ?? row.llm.exerciseMention}
                </p>
                {row.suggestedKg != null ? (
                  <p className="mt-1 text-sm text-blue-600 dark:text-cyan-300">
                    {row.suggestedKg} kg / {kgToLb(row.suggestedKg)} lb
                    {row.suggestedKgMax != null
                      ? ` — ${row.suggestedKgMax} kg / ${kgToLb(row.suggestedKgMax)} lb`
                      : ""}
                  </p>
                ) : row.llm.prescribedWeight != null ? (
                  <p className="mt-1 text-sm text-blue-600 dark:text-cyan-300">
                    {row.llm.prescribedWeight} {row.llm.prescribedWeightUnit ?? "kg"}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-slate-500">{row.note}</p>
              </div>
            ))}
          </div>
        ) : null}

        {logging ? (
          <div className="mt-6 border-t border-slate-200/80 pt-5 dark:border-white/[0.07]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-slate-950 dark:text-white">Log exercises</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Recognized movements will be saved as normal exercise sessions.
                </p>
              </div>
              <button type="button" onClick={() => setLogging(false)} className="text-xs font-semibold text-slate-500">
                Cancel
              </button>
            </div>

            <h4 className="mt-5 text-sm font-bold text-slate-900 dark:text-white">Matched exercises</h4>

            <div className="mt-3 space-y-2">
              {movements.map((movement) => (
                <div key={movement.key} className="grid gap-2 rounded-xl bg-slate-50 p-3 dark:bg-white/[0.035] sm:grid-cols-[minmax(0,1.5fr)_90px_110px_80px_auto]">
                  <select
                    value={movement.exerciseId}
                    onChange={(event) =>
                      setMovements((current) =>
                        current.map((item) => (item.key === movement.key ? { ...item, exerciseId: event.target.value } : item))
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="">
                      {movement.detectedName ? `Match “${movement.detectedName}”` : "Select exercise"}
                    </option>
                    {exercises.map((exercise) => (
                      <option key={exercise.id} value={exercise.id}>{exercise.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={movement.reps}
                    onChange={(event) =>
                      setMovements((current) =>
                        current.map((item) => (item.key === movement.key ? { ...item, reps: event.target.value } : item))
                      )
                    }
                    aria-label="Repetitions"
                    placeholder="Reps"
                    className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={movement.weight}
                    onChange={(event) =>
                      setMovements((current) =>
                        current.map((item) => (item.key === movement.key ? { ...item, weight: event.target.value } : item))
                      )
                    }
                    aria-label="Weight"
                    placeholder="Weight"
                    className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                  <select
                    value={movement.weightUnit}
                    onChange={(event) =>
                      setMovements((current) =>
                        current.map((item) =>
                          item.key === movement.key ? { ...item, weightUnit: event.target.value as "kg" | "lb" } : item
                        )
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="kg">kg</option>
                    <option value="lb">lb</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setMovements((current) => current.filter((item) => item.key !== movement.key))}
                    className="rounded-lg px-2 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10"
                  >
                    Remove
                  </button>
                </div>
              ))}
              {movements.length === 0 ? (
                <p className="text-xs text-slate-500">No exercises from this WOD match your exercise catalog.</p>
              ) : null}
            </div>

            {submitError ? <p className="mt-3 text-sm text-rose-600 dark:text-rose-300">{submitError}</p> : null}
            <button
              type="button"
              onClick={saveExercises}
              disabled={isPending || validMovements.length === 0}
              className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 disabled:opacity-50"
            >
              {isPending ? "Saving…" : "Save exercises"}
            </button>
          </div>
        ) : null}

        {saved ? (
          <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300">
            Exercise sessions logged successfully.
          </p>
        ) : null}
      </div>
    </section>
  );
}
