import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NotFoundError, RepositoryError } from "@/server/errors";
import type { Database, DbInsert, DbRow, DbUpdate } from "@/types/database";

type DbClient = SupabaseClient<Database>;
type RunSessionRow = DbRow<"run_session">;
type RunSplitRow = DbRow<"run_split">;
type RunSessionInsert = DbInsert<"run_session">;
type RunSessionUpdate = DbUpdate<"run_session">;
type RunSplitInsert = DbInsert<"run_split">;

async function getClient(client?: DbClient) {
  return client ?? createSupabaseServerClient();
}

export async function createRunSession(
  payload: Omit<RunSessionInsert, "user_id">,
  userId: string,
  client?: DbClient
): Promise<RunSessionRow> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("run_session")
    .insert({ ...payload, user_id: userId })
    .select()
    .single();

  if (error) {
    throw new RepositoryError("Failed to create run session.", { cause: error });
  }

  return data as RunSessionRow;
}

export async function createRunSplits(
  payloads: RunSplitInsert[],
  userId: string,
  client?: DbClient
): Promise<RunSplitRow[]> {
  if (payloads.length === 0) return [];

  const db = await getClient(client);
  const runIds = [...new Set(payloads.map((p) => p.run_session_id))];
  const { data: owned, error: ownedError } = await db
    .from("run_session")
    .select("id")
    .eq("user_id", userId)
    .in("id", runIds);

  if (ownedError) {
    throw new RepositoryError("Failed to verify run ownership for splits.", { cause: ownedError });
  }

  const ownedIds = new Set((owned ?? []).map((r) => r.id));
  if (runIds.some((id) => !ownedIds.has(id))) {
    throw new NotFoundError("Run session not found.", { code: "RUN_NOT_FOUND" });
  }

  const { data, error } = await db.from("run_split").insert(payloads).select();

  if (error) {
    throw new RepositoryError("Failed to create run splits.", { cause: error });
  }

  return (data ?? []) as RunSplitRow[];
}

export async function createRunWithSplits(
  sessionPayload: Omit<RunSessionInsert, "user_id">,
  splitPayloads: Omit<RunSplitInsert, "run_session_id">[],
  userId: string,
  client?: DbClient
) {
  const db = await getClient(client);
  const run = await createRunSession(sessionPayload, userId, db);

  try {
    const splits = await createRunSplits(
      splitPayloads.map((s, i) => ({
        ...s,
        run_session_id: run.id,
        split_index: s.split_index ?? i + 1
      })),
      userId,
      db
    );
    return { run, splits };
  } catch (error) {
    await db.from("run_session").delete().eq("id", run.id);
    throw error;
  }
}

export async function getRunSessionById(runId: string, userId: string, client?: DbClient): Promise<RunSessionRow> {
  const db = await getClient(client);
  const { data, error } = await db.from("run_session").select().eq("id", runId).eq("user_id", userId).maybeSingle();

  if (error) {
    throw new RepositoryError("Failed to fetch run session.", { cause: error });
  }
  if (!data) {
    throw new NotFoundError("Run session not found.", { code: "RUN_NOT_FOUND" });
  }

  return data as RunSessionRow;
}

export async function listSplitsByRunId(runId: string, userId: string, client?: DbClient): Promise<RunSplitRow[]> {
  const db = await getClient(client);
  await getRunSessionById(runId, userId, db);

  const { data, error } = await db
    .from("run_split")
    .select()
    .eq("run_session_id", runId)
    .order("split_index", { ascending: true });

  if (error) {
    throw new RepositoryError("Failed to list run splits.", { cause: error });
  }

  return (data ?? []) as RunSplitRow[];
}

export async function getRunWithSplits(runId: string, userId: string, client?: DbClient) {
  const db = await getClient(client);
  const run = await getRunSessionById(runId, userId, db);
  const splits = await listSplitsByRunId(runId, userId, db);
  return { run, splits };
}

export async function listRunSessions(userId: string, limit = 50, client?: DbClient): Promise<RunSessionRow[]> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("run_session")
    .select()
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new RepositoryError("Failed to list run sessions.", { cause: error });
  }

  return (data ?? []) as RunSessionRow[];
}

export async function listRunsInDateRange(
  userId: string,
  fromDate: string,
  toDate: string,
  client?: DbClient
): Promise<RunSessionRow[]> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("run_session")
    .select()
    .eq("user_id", userId)
    .gte("date", fromDate)
    .lte("date", toDate)
    .order("date", { ascending: false });

  if (error) {
    throw new RepositoryError("Failed to list runs in date range.", { cause: error });
  }

  return (data ?? []) as RunSessionRow[];
}

export async function updateRunSession(
  runId: string,
  payload: Omit<RunSessionUpdate, "user_id">,
  userId: string,
  client?: DbClient
): Promise<RunSessionRow> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("run_session")
    .update(payload)
    .eq("id", runId)
    .eq("user_id", userId)
    .select()
    .maybeSingle();

  if (error) {
    throw new RepositoryError("Failed to update run session.", { cause: error });
  }
  if (!data) {
    throw new NotFoundError("Run session not found.", { code: "RUN_NOT_FOUND" });
  }

  return data as RunSessionRow;
}

export async function replaceRunSplits(
  runId: string,
  splitPayloads: Omit<RunSplitInsert, "run_session_id">[],
  userId: string,
  client?: DbClient
): Promise<RunSplitRow[]> {
  const db = await getClient(client);
  await getRunSessionById(runId, userId, db);

  const { error: deleteError } = await db.from("run_split").delete().eq("run_session_id", runId);
  if (deleteError) {
    throw new RepositoryError("Failed to clear run splits.", { cause: deleteError });
  }

  if (splitPayloads.length === 0) return [];

  return createRunSplits(
    splitPayloads.map((s, i) => ({
      ...s,
      run_session_id: runId,
      split_index: s.split_index ?? i + 1
    })),
    userId,
    db
  );
}

export async function updateRunWithSplits(
  runId: string,
  sessionPayload: Omit<RunSessionUpdate, "user_id">,
  splitPayloads: Omit<RunSplitInsert, "run_session_id">[] | undefined,
  userId: string,
  client?: DbClient
) {
  const db = await getClient(client);
  const run = await updateRunSession(runId, sessionPayload, userId, db);
  const splits =
    splitPayloads === undefined
      ? await listSplitsByRunId(runId, userId, db)
      : await replaceRunSplits(runId, splitPayloads, userId, db);
  return { run, splits };
}

export async function deleteRunSession(runId: string, userId: string, client?: DbClient): Promise<void> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("run_session")
    .delete()
    .eq("id", runId)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();

  if (error) {
    throw new RepositoryError("Failed to delete run session.", { cause: error });
  }
  if (!data) {
    throw new NotFoundError("Run session not found.", { code: "RUN_NOT_FOUND" });
  }
}
