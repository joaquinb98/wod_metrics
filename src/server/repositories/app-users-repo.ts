import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NotFoundError, RepositoryError } from "@/server/errors";
import type { Database, DbInsert, DbRow, DbUpdate } from "@/types/database";

type DbClient = SupabaseClient<Database>;
type AppUserRow = DbRow<"app_users">;
type AppUserInsert = DbInsert<"app_users">;
type AppUserUpdate = DbUpdate<"app_users">;

async function getClient(client?: DbClient) {
  return client ?? createSupabaseServerClient();
}

function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: string }).code;
  return code === "PGRST205" || code === "42P01";
}

export async function getAppUserById(userId: string, client?: DbClient): Promise<AppUserRow | null> {
  const db = await getClient(client);
  const { data, error } = await db.from("app_users").select().eq("id", userId).maybeSingle();

  if (error) {
    if (isMissingTableError(error)) return null;
    console.error("[app-users-repo] getAppUserById failed:", error);
    throw new RepositoryError("Failed to fetch app user.", { cause: error });
  }

  return data as AppUserRow | null;
}

export async function requireAppUser(userId: string, client?: DbClient): Promise<AppUserRow> {
  const appUser = await getAppUserById(userId, client);

  if (!appUser) {
    throw new NotFoundError("App user not found.", { code: "APP_USER_NOT_FOUND" });
  }

  return appUser;
}

export async function listPendingAppUsers(client?: DbClient): Promise<AppUserRow[]> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("app_users")
    .select()
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    throw new RepositoryError("Failed to list pending users.", { cause: error });
  }

  return (data ?? []) as AppUserRow[];
}

export async function updateAppUserStatus(
  userId: string,
  status: "pending" | "approved" | "rejected",
  client?: DbClient
): Promise<AppUserRow> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("app_users")
    .update({ status })
    .eq("id", userId)
    .select()
    .single();

  if (error) {
    throw new RepositoryError("Failed to update user status.", { cause: error });
  }

  return data as AppUserRow;
}
