import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { RepositoryError, NotFoundError } from "@/server/errors";
import { createSets, listSetsBySessionId } from "@/server/repositories/set-repo";
import type { Database, DbInsert, DbRow, DbUpdate } from "@/types/database";

type DbClient = SupabaseClient<Database>;
type SessionRow = DbRow<"session">;
type SessionInsert = DbInsert<"session">;
type SessionUpdate = DbUpdate<"session">;
type SetInsert = DbInsert<"set">;

async function getClient(client?: DbClient) {
  return client ?? createSupabaseServerClient();
}

export async function createSession(payload: Omit<SessionInsert, "user_id">, userId: string, client?: DbClient): Promise<SessionRow> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("session")
    .insert({
      ...payload,
      user_id: userId
    })
    .select()
    .single();

  if (error) {
    throw new RepositoryError("Failed to create session.", { cause: error });
  }

  return data as SessionRow;
}

export async function getSessionById(sessionId: string, userId: string, client?: DbClient): Promise<SessionRow> {
  const db = await getClient(client);
  const { data, error } = await db.from("session").select().eq("id", sessionId).eq("user_id", userId).maybeSingle();

  if (error) {
    throw new RepositoryError("Failed to fetch session.", { cause: error });
  }

  if (!data) {
    throw new NotFoundError("Session not found.", { code: "SESSION_NOT_FOUND" });
  }

  return data as SessionRow;
}

export async function listSessionsByExerciseId(
  exerciseId: string,
  userId: string,
  client?: DbClient
): Promise<SessionRow[]> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("session")
    .select()
    .eq("exercise_id", exerciseId)
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new RepositoryError("Failed to list sessions for exercise.", { cause: error });
  }

  return (data ?? []) as SessionRow[];
}

export async function listSessionsByExerciseIds(
  exerciseIds: string[],
  userId: string,
  client?: DbClient
): Promise<SessionRow[]> {
  if (exerciseIds.length === 0) {
    return [];
  }

  const db = await getClient(client);
  const uniqueExerciseIds = [...new Set(exerciseIds)];
  const { data, error } = await db
    .from("session")
    .select()
    .eq("user_id", userId)
    .in("exercise_id", uniqueExerciseIds)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new RepositoryError("Failed to list sessions for exercises.", { cause: error });
  }

  return (data ?? []) as SessionRow[];
}

export async function listRecentSessions(userId: string, limit = 20, client?: DbClient): Promise<SessionRow[]> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("session")
    .select()
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new RepositoryError("Failed to list recent sessions.", { cause: error });
  }

  return (data ?? []) as SessionRow[];
}

export async function updateSession(
  sessionId: string,
  payload: Omit<SessionUpdate, "user_id">,
  userId: string,
  client?: DbClient
): Promise<SessionRow> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("session")
    .update(payload)
    .eq("id", sessionId)
    .eq("user_id", userId)
    .select()
    .maybeSingle();

  if (error) {
    throw new RepositoryError("Failed to update session.", { cause: error });
  }

  if (!data) {
    throw new NotFoundError("Session not found.", { code: "SESSION_NOT_FOUND" });
  }

  return data as SessionRow;
}

export async function deleteSession(sessionId: string, userId: string, client?: DbClient): Promise<void> {
  const db = await getClient(client);
  const { data, error } = await db.from("session").delete().eq("id", sessionId).eq("user_id", userId).select("id").maybeSingle();

  if (error) {
    throw new RepositoryError("Failed to delete session.", { cause: error });
  }

  if (!data) {
    throw new NotFoundError("Session not found.", { code: "SESSION_NOT_FOUND" });
  }
}

export async function createSessionWithSets(
  sessionPayload: Omit<SessionInsert, "user_id">,
  setPayloads: Omit<SetInsert, "session_id">[],
  userId: string,
  client?: DbClient
) {
  const db = await getClient(client);
  const session = await createSession(sessionPayload, userId, db);

  try {
    const sets = await createSets(
      setPayloads.map((setPayload) => ({ ...setPayload, session_id: session.id })),
      userId,
      db
    );

    return { session, sets };
  } catch (error) {
    // Supabase client does not provide cross-table transaction primitives; rollback manually.
    await db.from("session").delete().eq("id", session.id);
    throw error;
  }
}

export async function getSessionWithSets(sessionId: string, userId: string, client?: DbClient) {
  const db = await getClient(client);
  const session = await getSessionById(sessionId, userId, db);
  const sets = await listSetsBySessionId(sessionId, userId, db);

  return { session, sets };
}
