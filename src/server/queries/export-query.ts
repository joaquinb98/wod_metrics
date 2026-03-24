import { createSupabaseServerClient } from "@/lib/supabase/server";
import { RepositoryError } from "@/server/errors";

export type ExportRow = {
  exercise: string;
  category: string;
  date: string;
  reps: number;
  weight: number | null;
  unit: string;
};

type SetWithSession = {
  reps: number;
  weight: number | null;
  weight_unit: string;
  session: {
    date: string;
    exercise: { name: string; category: string };
  } | null;
};

export async function getExportData(): Promise<ExportRow[]> {
  const supabase = await createSupabaseServerClient();

  const { data: sets, error } = await supabase
    .from("set")
    .select(
      `
      reps,
      weight,
      weight_unit,
      session:session_id (
        date,
        exercise:exercise_id (
          name,
          category
        )
      )
    `
    )
    .order("created_at", { ascending: true });

  if (error) {
    throw new RepositoryError("Failed to fetch export data.", { cause: error });
  }

  const rows: ExportRow[] = [];

  for (const setEntry of (sets ?? []) as SetWithSession[]) {
    const session = setEntry.session;
    if (!session?.exercise) continue;

    rows.push({
      exercise: session.exercise.name,
      category: session.exercise.category,
      date: session.date,
      reps: setEntry.reps,
      weight: setEntry.weight,
      unit: setEntry.weight_unit ?? "kg"
    });
  }

  return rows;
}
