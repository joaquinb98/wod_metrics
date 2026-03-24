import { SessionEditForm } from "@/components/sessions/session-edit-form";
import { requireApprovedUserId } from "@/lib/auth/session";
import { getExerciseById } from "@/server/repositories/exercise-repo";
import { getSessionWithSets } from "@/server/repositories/session-repo";

type SessionEditPageProps = {
  params: Promise<{
    sessionId: string;
  }>;
};

export default async function SessionEditPage({ params }: SessionEditPageProps) {
  const userId = await requireApprovedUserId();
  const { sessionId } = await params;
  const { session, sets } = await getSessionWithSets(sessionId, userId);
  const exercise = await getExerciseById(session.exercise_id, userId);

  return (
    <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-900/65">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Edit Session</h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Update date, comment, and set values for this session.
      </p>
      <SessionEditForm session={session} exercise={exercise} sets={sets} />
    </section>
  );
}
