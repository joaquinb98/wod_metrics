"use client";

import { useMemo, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSessionAction } from "@/app/actions/session-create-action";
import { SetRowInput, type SetRowValue } from "@/components/sessions/set-row-input";
import { requiresWeightInput } from "@/lib/ui/exercise-category-rules";
import type { DbRow } from "@/types/database";

type SessionFormProps = {
  exercises: DbRow<"exercise">[];
  initialExerciseId?: string;
};

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function newSetRow(): SetRowValue {
  return { reps: "", weight: "", weightUnit: "kg" };
}

export function SessionForm({ exercises, initialExerciseId }: SessionFormProps) {
  const router = useRouter();
  const initialSelectedExerciseId =
    initialExerciseId !== undefined && exercises.some((exercise) => exercise.id === initialExerciseId)
      ? initialExerciseId
      : exercises[0]?.id ?? "";

  const [exerciseId, setExerciseId] = useState(initialSelectedExerciseId);
  const [date, setDate] = useState(todayIsoDate());
  const [comment, setComment] = useState("");
  const [sets, setSets] = useState<SetRowValue[]>([newSetRow()]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedExercise = useMemo(
    () => exercises.find((exercise) => exercise.id === exerciseId) ?? null,
    [exerciseId, exercises]
  );
  const weightRequired = selectedExercise ? requiresWeightInput(selectedExercise.category) : true;
  const canSubmit = useMemo(() => exerciseId.length > 0 && sets.length > 0, [exerciseId, sets.length]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (weightRequired && sets.some((setEntry) => setEntry.weight.trim() === "")) {
      setFeedback("Weight is required for this exercise category.");
      return;
    }

    const normalizedSets = sets.map((setEntry) => ({
      reps: Number(setEntry.reps),
      weight: weightRequired ? Number(setEntry.weight) : null,
      weightUnit: setEntry.weightUnit
    }));

    startTransition(async () => {
      const result = await createSessionAction({
        exerciseId,
        date,
        comment: comment.trim() === "" ? null : comment.trim(),
        sets: normalizedSets
      });

      if (!result.ok) {
        setFeedback(result.error.message);
        return;
      }

      router.push(`/exercises/${exerciseId}`);
    });
  }

  if (exercises.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500 dark:border-slate-600 dark:bg-slate-900/50 dark:text-slate-400">
        Create at least one exercise before logging sessions.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-white/[0.07] dark:bg-white/[0.025] sm:grid-cols-3">
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Exercise</span>
          <select
            value={exerciseId}
            onChange={(event) => setExerciseId(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          >
            {exercises.map((exercise) => (
              <option key={exercise.id} value={exercise.id}>
                {exercise.name}
              </option>
            ))}
          </select>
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

        <label className="sm:col-span-3">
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
            onClick={() => setSets((current) => [...current, newSetRow()])}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Add set
          </button>
        </div>

        {sets.map((setEntry, index) => (
          <SetRowInput
            key={`set-${index}`}
            index={index}
            value={setEntry}
            onChange={(next) => {
              setSets((current) => current.map((existing, i) => (i === index ? next : existing)));
            }}
            onRemove={() => {
              setSets((current) => current.filter((_, i) => i !== index));
            }}
            disableRemove={sets.length === 1}
            weightRequired={weightRequired}
          />
        ))}
      </section>

      <div className="flex items-center justify-between">
        <button
          type="submit"
          disabled={!canSubmit || isPending}
          className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Saving..." : "Save session"}
        </button>
        {feedback ? <p className="text-sm text-slate-600 dark:text-slate-300">{feedback}</p> : null}
      </div>
    </form>
  );
}
