"use client";

import { useEffect, useMemo, useState } from "react";
import { ExerciseCreateForm } from "@/components/exercises/exercise-create-form";
import { ExerciseRow } from "@/components/exercises/exercise-row";
import type { DbRow } from "@/types/database";

type ExerciseListProps = {
  initialExercises: DbRow<"exercise">[];
};

export function ExerciseList({ initialExercises }: ExerciseListProps) {
  const [exercises, setExercises] = useState(initialExercises);

  useEffect(() => {
    setExercises(initialExercises);
  }, [initialExercises]);

  const sortedExercises = useMemo(
    () => [...exercises].sort((a, b) => a.name.localeCompare(b.name)),
    [exercises]
  );

  return (
    <div className="space-y-4">
      <ExerciseCreateForm
        onCreated={(newExercise) => {
          setExercises((current) => [newExercise, ...current]);
        }}
      />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Exercise List</h2>
        {sortedExercises.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500 dark:border-slate-600 dark:bg-slate-900/50 dark:text-slate-400">
            No exercises yet. Create your first exercise above.
          </p>
        ) : (
          <ul className="space-y-2">
            {sortedExercises.map((exercise) => (
              <ExerciseRow
                key={exercise.id}
                exercise={exercise}
                onUpdated={(updated) => {
                  setExercises((current) =>
                    current.map((existing) => (existing.id === updated.id ? updated : existing))
                  );
                }}
                onDeleted={(exerciseId) => {
                  setExercises((current) => current.filter((existing) => existing.id !== exerciseId));
                }}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
