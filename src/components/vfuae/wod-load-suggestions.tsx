"use client";

import { useCallback, useState } from "react";
import { kgToLb } from "@/lib/metrics/barbell-plates";

type LlmItem = {
  exerciseMention: string;
  matchedExerciseId: string | null;
  matchConfidence: string;
  loadIntent: string;
  needsUser1Rm: boolean;
  singlePercent?: number;
  percentMin?: number;
  percentMax?: number;
  impliedPercentMin?: number;
  impliedPercentMax?: number;
  rpe?: number;
  rawSnippet: string;
};

type AnalyzeRow = {
  llm: LlmItem;
  exercise: { id: string; name: string; category: string } | null;
  bestOneRmKg: number | null;
  suggestedKg: number | null;
  suggestedKgMax: number | null;
  note: string;
};

type AnalyzeResponse = { items: AnalyzeRow[]; error?: string };

function kgLbLine(totalKg: number) {
  return (
    <span>
      {totalKg} kg <span className="text-slate-500">(≈ {kgToLb(totalKg)} lb)</span>
    </span>
  );
}

function SuggestedResult({ row }: { row: AnalyzeRow }) {
  if (row.suggestedKg == null) {
    return null;
  }
  const hasRange = row.suggestedKgMax != null && row.suggestedKgMax > row.suggestedKg + 0.0001;
  return (
    <div className="mt-1 space-y-1">
      {hasRange ? (
        <p className="font-medium text-slate-800 dark:text-slate-200">
          Lower: {kgLbLine(row.suggestedKg)}
          <span className="mx-2 text-slate-400">·</span>
          Upper: {kgLbLine(row.suggestedKgMax!)}
        </p>
      ) : (
        <p className="font-medium text-slate-800 dark:text-slate-200">Suggested: {kgLbLine(row.suggestedKg)}</p>
      )}
      {row.bestOneRmKg != null ? (
        <p className="text-xs text-slate-500">
          Reference 1RM: {row.bestOneRmKg} kg (≈ {kgToLb(row.bestOneRmKg)} lb)
        </p>
      ) : null}
    </div>
  );
}

export function WodLoadSuggestions({ wodText }: { wodText: string }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [rows, setRows] = useState<AnalyzeRow[] | null>(null);

  const run = useCallback(async () => {
    if (!wodText.trim()) return;
    setErr(null);
    setLoading(true);
    setRows(null);
    try {
      const res = await fetch("/api/vfuae/analyze", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wodText })
      });
      const json = (await res.json()) as AnalyzeResponse;
      if (!res.ok) {
        throw new Error((json as { error?: string }).error ?? res.statusText);
      }
      setRows(json.items ?? []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }, [wodText]);

  const empty = !wodText.trim();

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/30">
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">WOD load from 1RM</h3>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        An LLM reads the WOD, looks for %1RM or implicit intensity cues (e.g. "build to a heavy 5", "find your 5RM"),
        matches your exercises, and when you have a PR, shows the load in kg and lb (lower and upper bounds for ranges).
        Requires{" "}
        <code className="rounded bg-slate-100 px-1 text-xs dark:bg-slate-800">OPENAI_API_KEY</code> on the server.
      </p>
      <div className="mt-3">
        <button
          type="button"
          onClick={() => void run()}
          className="rounded-xl bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-200 dark:text-slate-900 dark:hover:bg-white"
          disabled={empty || loading}
        >
          {loading ? "Analyzing…" : "Suggest weights (LLM + PRs)"}
        </button>
      </div>
      {err ? (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {err}
        </p>
      ) : null}
      {rows && rows.length > 0 ? (
        <ul className="mt-4 space-y-3 text-sm">
          {rows.map((r, i) => (
            <li
              key={`${r.llm.exerciseMention}-${i}`}
              className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-600/60 dark:bg-slate-900/40"
            >
              <div className="flex flex-wrap items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                <span>
                  {r.exercise ? r.exercise.name : r.llm.exerciseMention}
                  {r.exercise ? (
                    <span className="ml-2 font-normal text-slate-500">({r.llm.exerciseMention})</span>
                  ) : null}
                </span>
                {r.llm.loadIntent === "implicit_heavy" ? (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                    estimated range
                  </span>
                ) : null}
              </div>
              <SuggestedResult row={r} />
              <p className="mt-2 text-slate-600 dark:text-slate-400">{r.note}</p>
              {r.llm.rawSnippet ? (
                <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500 dark:text-slate-500">“{r.llm.rawSnippet}”</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : rows && rows.length === 0 && !err ? (
        <p className="mt-3 text-sm text-slate-500">
          No load prescriptions found (no explicit %1RM nor implicit heavy/max cues), or the text is empty.
        </p>
      ) : null}
    </section>
  );
}
