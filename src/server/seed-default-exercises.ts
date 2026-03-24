import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

type ExerciseCategory = Database["public"]["Enums"]["exercise_category"];

const VALID_CATEGORIES: ExerciseCategory[] = ["weightlifting", "gym", "gymnastics"];

function parseCsv(content: string): { name: string; category: ExerciseCategory }[] {
  const lines = content.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];

  const [, ...rows] = lines;
  return rows
    .map((row) => {
      const [name, category] = row.split(",").map((s) => s.trim());
      if (!name || !category) return null;
      if (!VALID_CATEGORIES.includes(category as ExerciseCategory)) return null;
      return { name, category: category as ExerciseCategory };
    })
    .filter((r): r is { name: string; category: ExerciseCategory } => r !== null);
}

export async function loadDefaultExercises(): Promise<{ name: string; category: ExerciseCategory }[]> {
  const dataDir = join(process.cwd(), "data");
  const content = await readFile(join(dataDir, "default-exercises.csv"), "utf-8");
  return parseCsv(content);
}

export async function seedDefaultExercisesForUser(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<void> {
  const defaults = await loadDefaultExercises();
  if (defaults.length === 0) return;

  const rows = defaults.map((d) => ({
    name: d.name,
    category: d.category,
    user_id: userId
  }));

  const { error } = await supabase.from("exercise").insert(rows);

  if (error) {
    console.error("[seed] Failed to seed default exercises for user:", userId, error);
  }
}
