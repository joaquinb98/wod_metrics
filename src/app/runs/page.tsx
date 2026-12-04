import { RunList } from "@/components/runs/run-list";
import { PendingLink } from "@/components/navigation/pending-link";
import { PlusIcon } from "@/components/ui/app-icons";
import { requireApprovedUserId } from "@/lib/auth/session";
import { listRunSessions } from "@/server/repositories/run-repo";
import type { DbRow } from "@/types/database";

export default async function RunsPage() {
  const userId = await requireApprovedUserId();
  let runs: DbRow<"run_session">[] = [];
  let warning: string | null = null;

  try {
    runs = await listRunSessions(userId);
  } catch (error) {
    warning = error instanceof Error ? error.message : "Unable to load runs.";
  }

  return (
    <section className="app-panel p-5 sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="page-eyebrow">Endurance</p>
          <h1 className="page-title mt-2">Runs</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-600 dark:text-slate-400">
            Log outdoor or indoor runs from your Apple Watch summary — distance, time, HR, and optional km
            splits.
          </p>
        </div>
        <PendingLink
          href="/runs/new"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
        >
          <PlusIcon className="h-4 w-4" />
          Log run
        </PendingLink>
      </div>

      {warning ? (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          Data is unavailable right now: {warning}
        </p>
      ) : null}

      <div className="mt-6">
        <RunList runs={runs} />
      </div>
    </section>
  );
}
