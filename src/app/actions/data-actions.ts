"use server";

import { revalidatePath } from "next/cache";
import { requireAdminActionUserId } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createExercise } from "@/server/repositories/exercise-repo";
import { getExerciseByName } from "@/server/repositories/exercise-repo";
import { createSessionWithMetricsAndPr } from "@/server/services/session-create-service";
import { getExportData } from "@/server/queries/export-query";
import { failureResult, successResult, type ActionResult } from "@/app/actions/action-result";
import type { ExerciseCategory } from "@/types/database";

const CSV_HEADER = "exercise,category,date,reps,weight,unit";
const VALID_CATEGORIES: ExerciseCategory[] = ["weightlifting", "gym", "gymnastics"];
const VALID_UNITS = ["kg", "lb"] as const;

function escapeCsvField(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function parseDate(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const ddmmyyyy = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (ddmmyyyy) {
    const [, d, m, y] = ddmmyyyy;
    return `${y}-${m!.padStart(2, "0")}-${d!.padStart(2, "0")}`;
  }

  const yyyymmdd = trimmed.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (yyyymmdd) {
    const [, y, m, d] = yyyymmdd;
    return `${y}-${m!.padStart(2, "0")}-${d!.padStart(2, "0")}`;
  }

  return null;
}

export async function deleteAllDataAction(): Promise<ActionResult<{ deleted: boolean }>> {
  try {
    const userId = await requireAdminActionUserId();
    const supabase = await createSupabaseServerClient();

    const { error } = await supabase.from("exercise").delete().eq("user_id", userId);

    if (error) {
      throw error;
    }

    revalidatePath("/dashboard");
    revalidatePath("/exercises");

    return successResult({ deleted: true });
  } catch (error) {
    return failureResult(error);
  }
}

export async function exportDataAction(): Promise<ActionResult<{ csv: string }>> {
  try {
    await requireAdminActionUserId();
    const rows = await getExportData();

    const lines = [CSV_HEADER];
    for (const row of rows) {
      lines.push(
        [
          escapeCsvField(row.exercise),
          escapeCsvField(row.category),
          row.date,
          String(row.reps),
          row.weight === null ? "" : String(row.weight),
          escapeCsvField(row.unit)
        ].join(",")
      );
    }

    return successResult({ csv: lines.join("\n") });
  } catch (error) {
    return failureResult(error);
  }
}

type ImportRow = {
  exercise: string;
  category: ExerciseCategory;
  date: string;
  reps: number;
  weight: number | null;
  unit: "kg" | "lb";
};

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if (c === "," && !inQuotes) {
      result.push(current.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));
      current = "";
    } else {
      current += c;
    }
  }
  result.push(current.trim().replace(/^"|"$/g, "").replace(/""/g, '"'));
  return result;
}

function parseCsv(content: string): ImportRow[] {
  const lines = content.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];

  const headerCells = parseCsvLine(lines[0]!).map((c) => c.toLowerCase());
  const exerciseIdx = headerCells.indexOf("exercise");
  const categoryIdx = headerCells.indexOf("category");
  const dateIdx = headerCells.indexOf("date");
  const repsIdx = headerCells.indexOf("reps");
  const weightIdx = headerCells.indexOf("weight");
  const unitIdx = headerCells.indexOf("unit");

  if (exerciseIdx < 0 || categoryIdx < 0 || dateIdx < 0 || repsIdx < 0) return [];

  const rows: ImportRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i]!);

    const exercise = (values[exerciseIdx] ?? "").trim();
    const categoryRaw = (values[categoryIdx] ?? "").trim().toLowerCase();
    const dateStr = parseDate(values[dateIdx] ?? "");
    const reps = parseInt(values[repsIdx] ?? "0", 10);
    const weightVal = values[weightIdx ?? -1];
    const weight = weightVal === "" || weightVal === undefined ? null : parseFloat(weightVal);
    const unitRaw = (values[unitIdx ?? -1] ?? "kg").trim().toLowerCase();

    if (!exercise || !dateStr || isNaN(reps) || reps < 1) continue;
    if (!VALID_CATEGORIES.includes(categoryRaw as ExerciseCategory)) continue;
    const unit = VALID_UNITS.includes(unitRaw as "kg" | "lb") ? (unitRaw as "kg" | "lb") : "kg";

    rows.push({
      exercise,
      category: categoryRaw as ExerciseCategory,
      date: dateStr,
      reps,
      weight: weight !== null && !isNaN(weight) ? weight : null,
      unit
    });
  }

  return rows;
}

export async function importDataAction(csvContent: string): Promise<
  ActionResult<{
    exercisesCreated: number;
    sessionsCreated: number;
    setsCreated: number;
  }>
> {
  try {
    const userId = await requireAdminActionUserId();
    const rows = parseCsv(csvContent);

    if (rows.length === 0) {
      return {
        ok: false,
        error: {
          message: "No valid rows found in CSV. Expected columns: exercise, category, date, reps, weight, unit.",
          code: "IMPORT_EMPTY"
        }
      };
    }

    const exerciseCache = new Map<string, string>();
    let exercisesCreated = 0;

    const sessionsByKey = new Map<string, ImportRow[]>();
    for (const row of rows) {
      const key = `${row.exercise}|${row.date}`;
      const list = sessionsByKey.get(key) ?? [];
      list.push(row);
      sessionsByKey.set(key, list);
    }

    const uniqueExercises = new Map<string, ExerciseCategory>();
    for (const [key] of sessionsByKey) {
      const [exerciseName, date] = key.split("|");
      const category = sessionsByKey.get(key)![0]!.category;
      if (!uniqueExercises.has(exerciseName)) {
        uniqueExercises.set(exerciseName, category);
      }
    }

    for (const [exerciseName, category] of uniqueExercises) {
      let exerciseId = exerciseCache.get(exerciseName);
      if (!exerciseId) {
        let existing: Awaited<ReturnType<typeof getExerciseByName>> = null;
        try {
          existing = await getExerciseByName(exerciseName, userId);
        } catch {
          existing = null;
        }
        if (existing) {
          exerciseId = existing.id;
        } else {
          const created = await createExercise({ name: exerciseName, category }, userId);
          exerciseId = created.id;
          exercisesCreated++;
        }
        exerciseCache.set(exerciseName, exerciseId);
      }
    }

    const CONCURRENCY = 10;
    const sessionEntries = Array.from(sessionsByKey.entries());
    let sessionsCreated = 0;
    let setsCreated = 0;

    for (let i = 0; i < sessionEntries.length; i += CONCURRENCY) {
      const chunk = sessionEntries.slice(i, i + CONCURRENCY);
      const results = await Promise.all(
        chunk.map(async ([key, setRows]) => {
          const [exerciseName] = key.split("|");
          const exerciseId = exerciseCache.get(exerciseName)!;
          const date = setRows[0]!.date;
          const sets = setRows.map((r) => ({
            reps: r.reps,
            weight: r.weight,
            weightUnit: r.unit as "kg" | "lb"
          }));

          await createSessionWithMetricsAndPr({
            userId,
            exerciseId,
            date,
            sets
          });

          return { sessions: 1, sets: sets.length };
        })
      );

      for (const r of results) {
        sessionsCreated += r.sessions;
        setsCreated += r.sets;
      }
    }

    revalidatePath("/dashboard");
    revalidatePath("/exercises");

    return successResult({
      exercisesCreated,
      sessionsCreated,
      setsCreated
    });
  } catch (error) {
    return failureResult(error);
  }
}
