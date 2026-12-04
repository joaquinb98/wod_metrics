import { RunForm } from "@/components/runs/run-form";
import { requireApprovedUserId } from "@/lib/auth/session";

export default async function NewRunPage() {
  await requireApprovedUserId();

  return (
    <section className="app-panel p-5 sm:p-7">
      <p className="page-eyebrow">Track your run</p>
      <h1 className="page-title mt-2">Log run</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
        Enter totals from Apple Fitness. Add km splits if you want pace and HR charts.
      </p>
      <div className="mt-6">
        <RunForm mode="create" />
      </div>
    </section>
  );
}
