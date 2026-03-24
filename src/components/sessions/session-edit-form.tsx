"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { updateSessionAction } from "@/app/actions/session-update-action";
import { SetRowInput, type SetRowValue } from "@/components/sessions/set-row-input";
import { SessionDeleteButton } from "@/components/sessions/session-delete-button";
import { requiresWeightInput } from "@/lib/ui/exercise-category-rules";
import type { DbRow } from "@/types/database";

type SessionEditFormProps = {
  session: DbRow<"session">;
  exercise: DbRow<"exercise">;
  sets: DbRow<"set">[];
};

function toSetValue(setEntry: DbRow<"set">): SetRowValue {
  return {
    reps: String(setEntry.reps),
    weight: setEntry.weight === null ? "" : String(setEntry.weight),
    weightUnit: setEntry.weight_unit
  };
}

function newSetRow(): SetRowValue {
  return { reps: "", weight: "", weightUnit: "kg" };
}

export function SessionEditForm({ session, exercise, sets }: SessionEditFormProps) {
  const router = useRouter();
  const [date, setDate] = useState(session.date);
  const [comment, setComment] = useState(session.comment ?? "");
  const [setRows, setSetRows] = useState<SetRowValue[]>(sets.length > 0 ? sets.map(toSetValue) : [newSetRow()]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const weightRequired = requiresWeightInput(exercise.category);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (weightRequired && setRows.some((setEntry) => setEntry.weight.trim() === "")) {
      setFeedback("Weight is required for this exercise category.");
      return;
    }

    startTransition(async () => {
      const result = await updateSessionAction({
        sessionId: session.id,
        date,
        comment: comment.trim() === "" ? null : comment.trim(),
        sets: setRows.map((setEntry) => ({
          reps: Number(setEntry.reps),
          weight: weightRequired ? Number(setEntry.weight) : null,
          weightUnit: setEntry.weightUnit
        }))
      });

      if (!result.ok) {
        setFeedback(result.error.message);
        return;
      }

      router.replace(`/exercises/${exercise.id}`);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900/65 dark:ring-slate-700/50 sm:grid-cols-2">
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Exercise</span>
          <input
            type="text"
            value={exercise.name}
            disabled
            className="w-full rounded-xl border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
          />
        </label>
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Date</span>
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          />
        </label>

        <label className="sm:col-span-2">
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Comment (optional)</span>
          <textarea
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            rows={2}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          />
        </label>
      </div>

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sets</h2>
          <button
            type="button"
            onClick={() => setSetRows((current) => [...current, newSetRow()])}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Add set
          </button>
        </div>

        {setRows.map((setEntry, index) => (
          <SetRowInput
            key={`set-${index}`}
            index={index}
            value={setEntry}
            onChange={(next) => {
              setSetRows((current) => current.map((existing, i) => (i === index ? next : existing)));
            }}
            onRemove={() => {
              setSetRows((current) => current.filter((_, i) => i !== index));
            }}
            disableRemove={setRows.length === 1}
            weightRequired={weightRequired}
          />
        ))}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={isPending}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60 dark:bg-blue-500 dark:hover:bg-blue-400"
          >
            {isPending ? "Saving..." : "Save changes"}
          </button>
          <a
            href={`/exercises/${exercise.id}`}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Back
          </a>
        </div>
        <SessionDeleteButton sessionId={session.id} redirectTo={`/exercises/${exercise.id}`} />
      </div>

      {feedback ? <p className="text-sm text-slate-600 dark:text-slate-300">{feedback}</p> : null}
    </form>
  );
}
