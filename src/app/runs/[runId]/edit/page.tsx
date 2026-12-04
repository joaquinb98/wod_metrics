import { notFound } from "next/navigation";
import { RunForm } from "@/components/runs/run-form";
import { requireApprovedUserId } from "@/lib/auth/session";
import { NotFoundError } from "@/server/errors";
import { getRunWithSplits } from "@/server/repositories/run-repo";

type EditRunPageProps = {
  params: Promise<{ runId: string }>;
};

export default async function EditRunPage({ params }: EditRunPageProps) {
  const userId = await requireApprovedUserId();
  const { runId } = await params;

  let data: Awaited<ReturnType<typeof getRunWithSplits>>;
  try {
    data = await getRunWithSplits(runId, userId);
  } catch (error) {
    if (error instanceof NotFoundError) notFound();
    throw error;
  }

  return (
    <section className="app-panel p-5 sm:p-7">
      <p className="page-eyebrow">Edit run</p>
      <h1 className="page-title mt-2">Update run</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
        Adjust totals or km splits from your Watch summary.
      </p>
      <div className="mt-6">
        <RunForm mode="edit" initial={{ ...data.run, splits: data.splits }} />
      </div>
    </section>
  );
}
