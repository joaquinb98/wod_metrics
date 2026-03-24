"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, useRef } from "react";
import { deleteAllDataAction, exportDataAction, importDataAction } from "@/app/actions/data-actions";

export function DataExportImport() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleExport() {
    setMessage(null);
    startTransition(async () => {
      const result = await exportDataAction();
      if (!result.ok) {
        setMessage(result.error.message);
        return;
      }
      const blob = new Blob([result.data.csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `wod-metrics-export-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage("Export downloaded.");
    });
  }

  function handleImportClick() {
    fileInputRef.current?.click();
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      const content = reader.result as string;
      startTransition(async () => {
        const result = await importDataAction(content);
        if (!result.ok) {
          setMessage(result.error.message);
          return;
        }
        const { exercisesCreated, sessionsCreated, setsCreated } = result.data;
        setMessage(
          `Imported: ${exercisesCreated} new exercises, ${sessionsCreated} sessions, ${setsCreated} sets.`
        );
        router.refresh();
      });
    };
    reader.readAsText(file);
    event.target.value = "";
  }

  function handleDownloadExample() {
    const example = `exercise,category,date,reps,weight,unit
Back Squat,weightlifting,2025-01-15,5,100,kg
Back Squat,weightlifting,2025-01-15,5,100,kg
Bench Press,weightlifting,2025-01-16,8,60,kg
Pull-ups,gym,2025-01-17,10,,kg`;
    const blob = new Blob([example], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "wod-metrics-import-example.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleDeleteAll() {
    setShowDeleteConfirm(true);
  }

  function handleDeleteConfirm() {
    setMessage(null);
    setShowDeleteConfirm(false);
    startTransition(async () => {
      const result = await deleteAllDataAction();
      if (!result.ok) {
        setMessage(result.error.message);
        return;
      }
      setMessage("All data deleted.");
      router.refresh();
    });
  }

  return (
    <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-700 dark:bg-slate-900/30">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Export / Import data</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Download all your exercises and sessions as CSV, or import from a CSV file. Format: exercise, category, date,
        reps, weight, unit.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleExport}
          disabled={isPending}
          className="rounded-xl bg-slate-700 px-4 py-2 text-sm font-medium text-white hover:bg-slate-600 disabled:opacity-60 dark:bg-slate-600 dark:hover:bg-slate-500"
        >
          {isPending ? "Exporting..." : "Export CSV"}
        </button>
        <button
          type="button"
          onClick={handleImportClick}
          disabled={isPending}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {isPending ? "Importing..." : "Import CSV"}
        </button>
        <button
          type="button"
          onClick={handleDownloadExample}
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Download CSV example
        </button>
        <button
          type="button"
          onClick={handleDeleteAll}
          disabled={isPending}
          className="rounded-xl border border-rose-300 px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:border-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
        >
          Delete all
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
          aria-hidden
        />
      </div>
      {showDeleteConfirm ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/50 p-3 dark:border-rose-800 dark:bg-rose-950/30">
          <p className="text-sm text-rose-800 dark:text-rose-200">
            Delete all exercises, sessions, and sets? This cannot be undone.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleDeleteConfirm}
              disabled={isPending}
              className="rounded-lg bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-60"
            >
              {isPending ? "Deleting..." : "Yes, delete all"}
            </button>
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={isPending}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
      {message ? (
        <p
          className={`mt-3 text-sm ${message.startsWith("Imported") ? "text-green-600 dark:text-green-400" : message.startsWith("All data") ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"}`}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
