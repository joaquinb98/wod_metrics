import type { SupabaseClient } from "@supabase/supabase-js";
import { deleteSession, getSessionById } from "@/server/repositories/session-repo";
import { recalculatePrLogForExercise } from "@/server/services/pr-recalculation";
import type { Database } from "@/types/database";

type DbClient = SupabaseClient<Database>;

type DeleteSessionServiceInput = {
  userId: string;
  sessionId: string;
  client?: DbClient;
};

export async function deleteSessionAndRecalculatePr(input: DeleteSessionServiceInput) {
  const session = await getSessionById(input.sessionId, input.userId, input.client);
  await deleteSession(input.sessionId, input.userId, input.client);
  const recalculation = await recalculatePrLogForExercise(session.exercise_id, input.userId, input.client);

  return {
    deletedSessionId: input.sessionId,
    exerciseId: session.exercise_id,
    recalculation
  };
}
