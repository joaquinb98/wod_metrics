"use client";

import { useState, useTransition, type FormEvent } from "react";
import { updateExerciseAction } from "@/app/actions/exercise-actions";
import type { DbRow, ExerciseCategory } from "@/types/database";

type ExerciseEditFormProps = {
  exercise: DbRow<"exercise">;
  onSaved: (exercise: DbRow<"exercise">) => void;
  onCancel: () => void;
};

const categoryOptions: ExerciseCategory[] = ["weightlifting", "gym", "gymnastics"];

export function ExerciseEditForm({ exercise, onSaved, onCancel }: ExerciseEditFormProps) {
  const [name, setName] = useState(exercise.name);
  const [category, setCategory] = useState<ExerciseCategory>(exercise.category);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await updateExerciseAction({
        id: exercise.id,
        name,
        category
      });

      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }

      onSaved(result.data);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-2 rounded-xl border border-slate-300 bg-slate-50 p-3 sm:grid-cols-4 dark:border-slate-700 dark:bg-slate-900/60">
      <input
        type="text"
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 sm:col-span-2 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
      />
      <select
        value={category}
        onChange={(event) => setCategory(event.target.value as ExerciseCategory)}
        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
      >
        {categoryOptions.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-blue-500 px-3 py-2 text-xs font-medium text-white hover:bg-blue-400 disabled:opacity-60"
        >
          Save
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Cancel
        </button>
      </div>
      {errorMessage ? <p className="text-sm text-rose-600 sm:col-span-4">{errorMessage}</p> : null}
    </form>
  );
}
