import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database, DbInsert, DbRow, DbUpdate } from "@/types/database";
import { NotFoundError, RepositoryError } from "@/server/errors";

type DbClient = SupabaseClient<Database>;
type ExerciseRow = DbRow<"exercise">;
type ExerciseInsert = DbInsert<"exercise">;
type ExerciseUpdate = DbUpdate<"exercise">;

async function getClient(client?: DbClient) {
  return client ?? createSupabaseServerClient();
}

export async function listExercises(userId: string, client?: DbClient): Promise<ExerciseRow[]> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("exercise")
    .select()
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new RepositoryError("Failed to list exercises.", { cause: error });
  }

  return (data ?? []) as ExerciseRow[];
}

export async function getExerciseByName(
  name: string,
  userId: string,
  client?: DbClient
): Promise<ExerciseRow | null> {
  const db = await getClient(client);
  const trimmed = name.trim();
  if (!trimmed) return null;

  const { data, error } = await db
    .from("exercise")
    .select()
    .eq("user_id", userId)
    .ilike("name", trimmed)
    .limit(1);

  if (error) {
    throw new RepositoryError("Failed to fetch exercise by name.", { cause: error });
  }

  const row = (data ?? [])[0];
  return (row as ExerciseRow) ?? null;
}

export async function getExerciseById(id: string, userId: string, client?: DbClient): Promise<ExerciseRow> {
  const db = await getClient(client);
  const { data, error } = await db.from("exercise").select().eq("id", id).eq("user_id", userId).maybeSingle();

  if (error) {
    throw new RepositoryError("Failed to fetch exercise.", { cause: error });
  }

  if (!data) {
    throw new NotFoundError("Exercise not found.", { code: "EXERCISE_NOT_FOUND" });
  }

  return data as ExerciseRow;
}

export async function createExercise(payload: Omit<ExerciseInsert, "user_id">, userId: string, client?: DbClient): Promise<ExerciseRow> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("exercise")
    .insert({
      ...payload,
      user_id: userId
    })
    .select()
    .single();

  if (error) {
    throw new RepositoryError("Failed to create exercise.", { cause: error });
  }

  return data as ExerciseRow;
}

export async function updateExercise(
  id: string,
  payload: Omit<ExerciseUpdate, "user_id">,
  userId: string,
  client?: DbClient
): Promise<ExerciseRow> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("exercise")
    .update(payload)
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .maybeSingle();

  if (error) {
    throw new RepositoryError("Failed to update exercise.", { cause: error });
  }

  if (!data) {
    throw new NotFoundError("Exercise not found.", { code: "EXERCISE_NOT_FOUND" });
  }

  return data as ExerciseRow;
}

export async function deleteExercise(id: string, userId: string, client?: DbClient): Promise<void> {
  const db = await getClient(client);
  const { data, error } = await db.from("exercise").delete().eq("id", id).eq("user_id", userId).select("id").maybeSingle();

  if (error) {
    throw new RepositoryError("Failed to delete exercise.", { cause: error });
  }

  if (!data) {
    throw new NotFoundError("Exercise not found.", { code: "EXERCISE_NOT_FOUND" });
  }
}
