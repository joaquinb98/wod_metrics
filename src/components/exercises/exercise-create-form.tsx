"use client";

import { useState, useTransition, type FormEvent } from "react";
import { createExerciseAction } from "@/app/actions/exercise-actions";
import type { DbRow, ExerciseCategory } from "@/types/database";

type ExerciseCreateFormProps = {
  onCreated: (exercise: DbRow<"exercise">) => void;
};

const categoryOptions: ExerciseCategory[] = ["weightlifting", "gym", "gymnastics"];

export function ExerciseCreateForm({ onCreated }: ExerciseCreateFormProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ExerciseCategory>("weightlifting");
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);

    startTransition(async () => {
      const result = await createExerciseAction({
        name,
        category
      });

      if (!result.ok) {
        setMessage(result.error.message);
        return;
      }

      onCreated(result.data);
      setName("");
      setCategory("weightlifting");
      setMessage("Exercise created.");
    });
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900/65 dark:ring-slate-700/50">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Create Exercise</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="sm:col-span-2">
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Name</span>
          <input
            type="text"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-blue-500/70 focus:ring-2 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
            placeholder="e.g. Back Squat"
          />
        </label>
        <label>
          <span className="mb-1 block text-sm text-slate-700 dark:text-slate-400">Category</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value as ExerciseCategory)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-blue-500/70 focus:ring-2 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
          >
            {categoryOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="submit"
          disabled={isPending}
          className="rounded-xl bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Creating..." : "Create"}
        </button>
        {message ? <p className="text-sm text-slate-600 dark:text-slate-300">{message}</p> : null}
      </div>
    </form>
  );
}
