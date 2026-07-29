import { PlanningChatClient } from "@/components/planning/planning-chat-client";
import { requireApprovedUserId } from "@/lib/auth/session";

export default async function PlanningPage() {
  await requireApprovedUserId();

  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50" style={{ minHeight: "70vh" }}>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Planning</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          AI-powered training assistant. Generate personalized WODs, get improvement advice, and analyze your progress using your real data.
        </p>
      </div>
      <div className="flex-1">
        <PlanningChatClient />
      </div>
    </section>
  );
}
