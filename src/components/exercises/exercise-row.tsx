"use client";

import { useState, useTransition } from "react";
import { PendingLink } from "@/components/navigation/pending-link";
import { deleteExerciseAction } from "@/app/actions/exercise-actions";
import { ExerciseEditForm } from "@/components/exercises/exercise-edit-form";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { DbRow } from "@/types/database";

type ExerciseRowProps = {
  exercise: DbRow<"exercise">;
  onUpdated: (exercise: DbRow<"exercise">) => void;
  onDeleted: (exerciseId: string) => void;
};

export function ExerciseRow({ exercise, onUpdated, onDeleted }: ExerciseRowProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await deleteExerciseAction({ id: exercise.id });
      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }

      setShowConfirm(false);
      onDeleted(exercise.id);
    });
  }

  if (isEditing) {
    return (
      <li className="space-y-2 rounded-xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900/65 dark:ring-slate-700/50">
        <ExerciseEditForm
          exercise={exercise}
          onSaved={(updatedExercise) => {
            setIsEditing(false);
            onUpdated(updatedExercise);
          }}
          onCancel={() => setIsEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className="rounded-2xl border border-slate-200/80 bg-white/70 p-3 dark:border-white/[0.07] dark:bg-white/[0.025]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <PendingLink
            href={`/exercises/${exercise.id}`}
            className="font-semibold text-slate-900 hover:text-blue-500 dark:text-slate-100 dark:hover:text-blue-300"
          >
            {exercise.name}
          </PendingLink>
          <p className="mt-0.5 text-xs font-medium capitalize text-slate-500 dark:text-slate-400">{exercise.category}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-medium text-white hover:bg-rose-500"
          >
            Delete
          </button>
        </div>
      </div>

      {errorMessage ? <p className="mt-2 text-sm text-rose-600">{errorMessage}</p> : null}

      <ConfirmDialog
        open={showConfirm}
        title="Delete exercise?"
        description="This action cannot be undone."
        confirmLabel="Delete"
        onCancel={() => setShowConfirm(false)}
        onConfirm={handleDelete}
        isLoading={isPending}
      />
    </li>
  );
}
