import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NotFoundError, RepositoryError } from "@/server/errors";
import type { Database, DbInsert, DbRow, DbUpdate } from "@/types/database";

type DbClient = SupabaseClient<Database>;
type ProfileRow = DbRow<"profiles">;
type ProfileInsert = DbInsert<"profiles">;
type ProfileUpdate = DbUpdate<"profiles">;

async function getClient(client?: DbClient) {
  return client ?? createSupabaseServerClient();
}

function isMissingProfilesTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const maybeCode = (error as { code?: string }).code;
  return maybeCode === "PGRST205" || maybeCode === "42P01";
}

export async function getProfileByUserId(userId: string, client?: DbClient): Promise<ProfileRow | null> {
  const db = await getClient(client);
  const { data, error } = await db.from("profiles").select().eq("id", userId).maybeSingle();

  if (error) {
    if (isMissingProfilesTableError(error)) {
      return null;
    }
    throw new RepositoryError("Failed to fetch profile.", { cause: error });
  }

  return data as ProfileRow | null;
}

export async function upsertProfile(
  userId: string,
  payload: Omit<ProfileInsert, "id"> & Omit<ProfileUpdate, "id">,
  client?: DbClient
): Promise<ProfileRow> {
  const db = await getClient(client);
  const { data, error } = await db
    .from("profiles")
    .upsert(
      {
        id: userId,
        ...payload
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (error) {
    throw new RepositoryError("Failed to save profile.", { cause: error });
  }

  return data as ProfileRow;
}

export async function requireProfileByUserId(userId: string, client?: DbClient): Promise<ProfileRow> {
  const profile = await getProfileByUserId(userId, client);

  if (!profile) {
    throw new NotFoundError("Profile not found.", { code: "PROFILE_NOT_FOUND" });
  }

  return profile;
}
