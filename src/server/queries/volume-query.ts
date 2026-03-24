import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { RepositoryError } from "@/server/errors";
import type { Database } from "@/types/database";

type DbClient = SupabaseClient<Database>;

export type MonthlyAggregate = {
  month: string;
  totalVolume: number;
  sessionCount: number;
};

function toKg(weight: number, weightUnit: "kg" | "lb"): number {
  return weightUnit === "lb" ? weight * 0.45359237 : weight;
}

function isUndefinedColumnError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && (error as { code?: string }).code === "42703";
}

function toMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

async function getClient(client?: DbClient) {
  return client ?? createSupabaseServerClient();
}

export async function getMonthlyVolumeAndSessions(client?: DbClient): Promise<MonthlyAggregate[]> {
  const db = await getClient(client);

  const { data: sessions, error: sessionsError } = await db.from("session").select("id,date");
  if (sessionsError) {
    throw new RepositoryError("Failed to fetch sessions for volume query.", { cause: sessionsError });
  }

  const { data: setsWithUnit, error: setsWithUnitError } = await db.from("set").select("session_id,reps,weight,weight_unit");
  const { data: setsLegacy, error: setsLegacyError } = isUndefinedColumnError(setsWithUnitError)
    ? await db.from("set").select("session_id,reps,weight")
    : { data: null, error: null };

  if (setsWithUnitError && !isUndefinedColumnError(setsWithUnitError)) {
    throw new RepositoryError("Failed to fetch sets for volume query.", { cause: setsWithUnitError });
  }
  if (setsLegacyError) {
    throw new RepositoryError("Failed to fetch sets for volume query.", { cause: setsLegacyError });
  }

  const sets =
    setsWithUnit ?? (setsLegacy ?? []).map((setEntry) => ({ ...setEntry, weight_unit: "kg" as const }));

  const sessionById = new Map((sessions ?? []).map((session) => [session.id, session]));
  const aggregates = new Map<string, MonthlyAggregate>();

  for (const session of sessions ?? []) {
    const month = toMonthKey(session.date);
    const current = aggregates.get(month) ?? { month, totalVolume: 0, sessionCount: 0 };
    current.sessionCount += 1;
    aggregates.set(month, current);
  }

  for (const setEntry of sets ?? []) {
    const session = sessionById.get(setEntry.session_id);
    if (!session || setEntry.weight === null) {
      continue;
    }

    const month = toMonthKey(session.date);
    const current = aggregates.get(month) ?? { month, totalVolume: 0, sessionCount: 0 };
    current.totalVolume += toKg(setEntry.weight, setEntry.weight_unit) * setEntry.reps;
    aggregates.set(month, current);
  }

  return Array.from(aggregates.values()).sort((a, b) => a.month.localeCompare(b.month));
}
