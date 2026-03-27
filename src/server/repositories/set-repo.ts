import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database, DbInsert, DbRow } from "@/types/database";
import { NotFoundError, RepositoryError } from "@/server/errors";

type DbClient = SupabaseClient<Database>;
type SetRow = DbRow<"set">;
type SetInsert = DbInsert<"set">;

function isUndefinedColumnError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: string }).code === "42703";
}

function withDefaultWeightUnit(setEntry: Partial<SetRow>): SetRow {
  return {
    id: String(setEntry.id),
    session_id: String(setEntry.session_id),
    reps: Number(setEntry.reps),
    weight: setEntry.weight ?? null,
    weight_unit: setEntry.weight_unit ?? "kg",
    created_at: String(setEntry.created_at)
  };
}

async function getClient(client?: DbClient) {
  return client ?? createSupabaseServerClient();
}

async function assertSessionOwnership(sessionId: string, userId: string, db: DbClient): Promise<void> {
  const { data, error } = await db.from("session").select("id").eq("id", sessionId).eq("user_id", userId).maybeSingle();

  if (error) {
    throw new RepositoryError("Failed to verify session ownership.", { cause: error });
  }

  if (!data) {
    throw new NotFoundError("Session not found.", { code: "SESSION_NOT_FOUND" });
  }
}

export async function listSetsBySessionId(sessionId: string, userId: string, client?: DbClient): Promise<SetRow[]> {
  const db = await getClient(client);
  await assertSessionOwnership(sessionId, userId, db);
  const { data, error } = await db
    .from("set")
    .select()
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });

  if (error) {
    throw new RepositoryError("Failed to fetch sets for session.", { cause: error });
  }

  return (data ?? []).map((setEntry) => withDefaultWeightUnit(setEntry as Partial<SetRow>));
}

/**
 * One query for all sets on many sessions (avoids N+1 and extra auth/DB load).
 * RLS on `set` restricts rows to the current user's sessions.
 */
export async function listSetsGroupedBySessionIds(
  sessionIds: string[],
  _userId: string,
  client?: DbClient
): Promise<Map<string, SetRow[]>> {
  const unique = [...new Set(sessionIds)];
  const grouped = new Map<string, SetRow[]>();
  for (const id of unique) {
    grouped.set(id, []);
  }
  if (unique.length === 0) {
    return grouped;
  }

  const db = await getClient(client);
  const { data, error } = await db
    .from("set")
    .select()
    .in("session_id", unique)
    .order("created_at", { ascending: true });

  if (error) {
    throw new RepositoryError("Failed to fetch sets for sessions.", { cause: error });
  }

  for (const row of data ?? []) {
    const setEntry = withDefaultWeightUnit(row as Partial<SetRow>);
    const list = grouped.get(setEntry.session_id) ?? [];
    list.push(setEntry);
    grouped.set(setEntry.session_id, list);
  }

  return grouped;
}

export async function createSets(payload: SetInsert[], userId: string, client?: DbClient): Promise<SetRow[]> {
  if (payload.length === 0) {
    return [];
  }

  const db = await getClient(client);
  const uniqueSessionIds = [...new Set(payload.map((entry) => entry.session_id))];
  await Promise.all(uniqueSessionIds.map((sessionId) => assertSessionOwnership(sessionId, userId, db)));
  const { data, error } = await db.from("set").insert(payload).select();

  if (error && isUndefinedColumnError(error)) {
    const legacyPayload = payload.map(({ weight_unit: _weightUnit, ...rest }) => rest);
    const { data: legacyData, error: legacyError } = await db.from("set").insert(legacyPayload).select();

    if (legacyError) {
      throw new RepositoryError("Failed to create sets.", { cause: legacyError });
    }

    return (legacyData ?? []).map((setEntry) => withDefaultWeightUnit(setEntry as Partial<SetRow>));
  }

  if (error) {
    throw new RepositoryError("Failed to create sets.", { cause: error });
  }

  return (data ?? []).map((setEntry) => withDefaultWeightUnit(setEntry as Partial<SetRow>));
}

export async function deleteSetsBySessionId(sessionId: string, userId: string, client?: DbClient): Promise<void> {
  const db = await getClient(client);
  await assertSessionOwnership(sessionId, userId, db);
  const { error } = await db.from("set").delete().eq("session_id", sessionId);

  if (error) {
    throw new RepositoryError("Failed to delete sets for session.", { cause: error });
  }
}

export async function replaceSetsForSession(
  sessionId: string,
  payload: Omit<SetInsert, "session_id">[],
  userId: string,
  client?: DbClient
): Promise<SetRow[]> {
  const db = await getClient(client);
  await assertSessionOwnership(sessionId, userId, db);

  const { error: deleteError } = await db.from("set").delete().eq("session_id", sessionId);
  if (deleteError) {
    throw new RepositoryError("Failed to replace sets for session.", { cause: deleteError });
  }

  const withSessionId: SetInsert[] = payload.map((setEntry) => ({
    ...setEntry,
    session_id: sessionId
  }));

  return createSets(withSessionId, userId, db);
}
