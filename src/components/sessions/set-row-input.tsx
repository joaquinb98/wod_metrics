"use client";

type SetRowValue = {
  reps: string;
  weight: string;
  weightUnit: WeightUnit;
};

type WeightUnit = "kg" | "lb";

type SetRowInputProps = {
  index: number;
  value: SetRowValue;
  onChange: (next: SetRowValue) => void;
  onRemove: () => void;
  disableRemove: boolean;
  weightRequired: boolean;
};

export function SetRowInput({
  index,
  value,
  onChange,
  onRemove,
  disableRemove,
  weightRequired
}: SetRowInputProps) {
  return (
    <div className="grid gap-2 rounded-xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900/65 dark:ring-slate-700/50 sm:grid-cols-4">
      <div>
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Set {index + 1}</p>
        <input
          type="number"
          min={1}
          step={1}
          value={value.reps}
          onChange={(event) => onChange({ ...value, reps: event.target.value })}
          placeholder="Reps"
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
        />
      </div>

      {weightRequired ? (
        <div className="sm:col-span-2">
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Weight</p>
          <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_92px]">
            <input
              type="number"
              min={0}
              step={0.5}
              required
              value={value.weight}
              onChange={(event) => onChange({ ...value, weight: event.target.value })}
              placeholder="Required"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
            />
            <select
              value={value.weightUnit}
              onChange={(event) => onChange({ ...value, weightUnit: event.target.value as WeightUnit })}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100"
            >
              <option value="kg">kg</option>
              <option value="lb">lb</option>
            </select>
          </div>
        </div>
      ) : (
        <div className="sm:col-span-2">
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Weight</p>
          <div className="rounded-xl border border-dashed border-slate-300 px-3 py-2 text-sm text-slate-500 dark:border-slate-600 dark:text-slate-400">
            Hidden for gymnastics
          </div>
        </div>
      )}

      <div className="sm:flex sm:items-end sm:justify-end">
        <button
          type="button"
          onClick={onRemove}
          disabled={disableRemove}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800 sm:w-auto"
        >
          Remove set
        </button>
      </div>
    </div>
  );
}

export type { SetRowValue, WeightUnit };
