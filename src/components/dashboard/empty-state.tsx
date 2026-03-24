import Link from "next/link";

export function DashboardEmptyState() {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/65">
      <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Start your training log</h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        You are signed in, but there is no workout data yet. Create an exercise first, then log your first session to
        unlock charts and PR insights.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href="/exercises"
          className="rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Create exercise
        </Link>
        <Link href="/sessions/new" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500">
          Log first session
        </Link>
      </div>
    </section>
  );
}
