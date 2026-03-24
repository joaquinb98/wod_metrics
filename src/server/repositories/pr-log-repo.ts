import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { RepositoryError } from "@/server/errors";
import type { Database, DbInsert, DbRow } from "@/types/database";

type DbClient = SupabaseClient<Database>;
type PrLogRow = DbRow<"pr_log">;
type PrLogInsert = DbInsert<"pr_log">;

async function getClient(client?: DbClient) {
  return client ?? createSupabaseServerClient();
}

export async function listPrLogsByExerciseId(exerciseId: string, userId: string, client?: DbClient): Promise<PrLogRow[]> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("pr_log")
    .select()
    .eq("exercise_id", exerciseId)
    .eq("user_id", userId)
    .order("detected_at", { ascending: true });

  if (error) {
    throw new RepositoryError("Failed to list PR logs.", { cause: error });
  }

  return (data ?? []) as PrLogRow[];
}

export async function getMaxRmValueForExercise(exerciseId: string, userId: string, client?: DbClient): Promise<number | null> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("pr_log")
    .select("rm_value")
    .eq("exercise_id", exerciseId)
    .eq("user_id", userId)
    .order("rm_value", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new RepositoryError("Failed to fetch max PR value.", { cause: error });
  }

  return data?.rm_value ?? null;
}

export async function createPrLogEntry(
  payload: Omit<PrLogInsert, "user_id">,
  userId: string,
  client?: DbClient
): Promise<PrLogRow> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("pr_log")
    .insert({
      ...payload,
      user_id: userId
    })
    .select()
    .single();

  if (error) {
    throw new RepositoryError("Failed to create PR log entry.", { cause: error });
  }

  return data as PrLogRow;
}

export async function createPrLogEntries(
  payload: Omit<PrLogInsert, "user_id">[],
  userId: string,
  client?: DbClient
): Promise<PrLogRow[]> {
  if (payload.length === 0) {
    return [];
  }

  const db = await getClient(client);
  const { data, error } = await db
    .from("pr_log")
    .insert(payload.map((entry) => ({ ...entry, user_id: userId })))
    .select();

  if (error) {
    throw new RepositoryError("Failed to create PR log entries.", { cause: error });
  }

  return (data ?? []) as PrLogRow[];
}

export async function deletePrLogsByExerciseId(exerciseId: string, userId: string, client?: DbClient): Promise<void> {
  const db = await getClient(client);
  const { error } = await db.from("pr_log").delete().eq("exercise_id", exerciseId).eq("user_id", userId);

  if (error) {
    throw new RepositoryError("Failed to delete PR logs for exercise.", { cause: error });
  }
}

export async function replacePrLogsForExercise(
  exerciseId: string,
  payload: Omit<PrLogInsert, "user_id">[],
  userId: string,
  client?: DbClient
): Promise<PrLogRow[]> {
  const db = await getClient(client);
  await deletePrLogsByExerciseId(exerciseId, userId, db);
  return createPrLogEntries(payload, userId, db);
}
