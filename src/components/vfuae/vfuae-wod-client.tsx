"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { VfuaeWodEntry } from "@/lib/vfuae/parse-wod-page";
import { WodLoadSuggestions } from "@/components/vfuae/wod-load-suggestions";

const DEFAULT_PROGRAM = "VogueFit";

/** Local calendar day as dd/mm/yyyy (matches VFUAE page). */
function localTodayDdMmYyyy(): string {
  const n = new Date();
  const d = String(n.getDate()).padStart(2, "0");
  const m = String(n.getMonth() + 1).padStart(2, "0");
  const y = n.getFullYear();
  return `${d}/${m}/${y}`;
}

type VfuaeApiResponse = {
  totalBlocks: number;
  programs: string[];
  locations: string[];
  dates: string[];
  entries: VfuaeWodEntry[];
};

const empty: VfuaeApiResponse = {
  totalBlocks: 0,
  programs: [],
  locations: [],
  dates: [],
  entries: []
};

export function VfuaeWodClient() {
  const idProgram = useId();
  const idLocation = useId();
  const idDate = useId();
  const [data, setData] = useState<VfuaeApiResponse>(empty);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingWod, setLoadingWod] = useState(false);
  const [program, setProgram] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [showNoMatch, setShowNoMatch] = useState(false);
  const defaultsAppliedRef = useRef(false);

  const fetchVfuae = useCallback(
    async (withFilter?: { program: string; location: string; date: string }) => {
      setError(null);
      const isFilter = Boolean(withFilter?.program && withFilter?.location && withFilter?.date);
      if (isFilter) {
        setLoadingWod(true);
      } else {
        setLoading(true);
        setShowNoMatch(false);
      }
      try {
        const u = new URL("/api/vfuae", window.location.origin);
        if (isFilter && withFilter) {
          u.searchParams.set("program", withFilter.program);
          u.searchParams.set("location", withFilter.location);
          u.searchParams.set("date", withFilter.date);
        }
        const res = await fetch(u.toString(), { credentials: "include" });
        const json = (await res.json()) as { error?: string } & VfuaeApiResponse;
        if (!res.ok) {
          throw new Error(json.error ?? res.statusText);
        }
        const nextEntries = json.entries ?? [];
        setData({
          totalBlocks: json.totalBlocks,
          programs: json.programs,
          locations: json.locations,
          dates: json.dates,
          entries: nextEntries
        });
        if (isFilter) {
          setShowNoMatch(nextEntries.length === 0);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "Request failed");
        if (isFilter) {
          setShowNoMatch(false);
        }
      } finally {
        setLoading(false);
        setLoadingWod(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchVfuae();
  }, [fetchVfuae]);

  /** After first options load: VogueFit, Yas Marina, today (or latest in snapshot) — then fetch that WOD automatically. */
  useEffect(() => {
    if (loading || defaultsAppliedRef.current) {
      return;
    }
    if (!data.programs.length || !data.locations.length || !data.dates.length) {
      return;
    }
    const programValue = data.programs.includes(DEFAULT_PROGRAM) ? DEFAULT_PROGRAM : "";
    const locationValue = data.locations.find((l) => l.toLowerCase().includes("yas marina")) ?? "";
    const today = localTodayDdMmYyyy();
    const dateValue = data.dates.includes(today) ? today : (data.dates[data.dates.length - 1] ?? "");

    if (programValue) {
      setProgram(programValue);
    }
    if (locationValue) {
      setLocation(locationValue);
    }
    if (dateValue) {
      setDate(dateValue);
    }
    if (programValue && locationValue && dateValue) {
      void fetchVfuae({ program: programValue, location: locationValue, date: dateValue });
    }
    defaultsAppliedRef.current = true;
  }, [loading, data.programs, data.locations, data.dates, fetchVfuae]);

  const canLoad = Boolean(program && location && date);
  const showResults = data.entries.length > 0;
  const wodTextForAnalysis = useMemo(
    () => (showResults ? data.entries.map((e) => e.body).join("\n\n---\n\n") : ""),
    [data.entries, showResults]
  );

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Option lists are loaded from{" "}
        <a
          href="https://vfuae.com/wod/"
          className="text-blue-600 underline hover:text-blue-500 dark:text-blue-400"
          target="_blank"
          rel="noreferrer"
        >
          vfuae.com/wod
        </a>
        . Choose <strong>program</strong>, <strong>location</strong>, and <strong>date</strong> (dropdowns only), then
        load the WOD. Use Refresh to update the lists.
      </p>

      {error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading options from VFUAE…</p>
      ) : (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {data.totalBlocks} WOD block{data.totalBlocks === 1 ? "" : "s"} in the current page snapshot.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1">
          <label htmlFor={idProgram} className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Program
          </label>
          <select
            id={idProgram}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            value={program}
            onChange={(e) => setProgram(e.target.value)}
            disabled={loading}
          >
            <option value="">Select program…</option>
            {data.programs.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label htmlFor={idLocation} className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Location
          </label>
          <select
            id={idLocation}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            disabled={loading}
          >
            <option value="">Select location…</option>
            {data.locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1 sm:col-span-2 lg:col-span-1">
          <label htmlFor={idDate} className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Date
          </label>
          <select
            id={idDate}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={loading}
          >
            <option value="">Select date…</option>
            {data.dates.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void fetchVfuae()}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
          disabled={loading || loadingWod}
        >
          Refresh options
        </button>
        <button
          type="button"
          onClick={() => {
            if (program && location && date) {
              void fetchVfuae({ program, location, date });
            }
          }}
          className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50"
          disabled={!canLoad || loadingWod}
        >
          {loadingWod ? "Loading…" : "Load WOD"}
        </button>
      </div>

      {showNoMatch ? (
        <p className="text-sm text-amber-800 dark:text-amber-200/90">
          No WOD for that combination in the current snapshot. Try other values or use Refresh.
        </p>
      ) : null}

      {showResults ? (
        <div className="space-y-3">
          {data.entries.map((entry) => (
            <article
              key={entry.listId}
              className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-700/60 dark:bg-slate-900/50"
            >
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm text-slate-500 dark:text-slate-400">
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {entry.program} — {entry.location}
                </span>
                <span>{entry.date}</span>
              </div>
              <div className="whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200">{entry.body}</div>
            </article>
          ))}
          <WodLoadSuggestions wodText={wodTextForAnalysis} />
        </div>
      ) : null}
    </div>
  );
}
