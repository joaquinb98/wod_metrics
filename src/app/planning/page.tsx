import { PlanningChatClient } from "@/components/planning/planning-chat-client";
import { requireApprovedUserId } from "@/lib/auth/session";

export default async function PlanningPage() {
  await requireApprovedUserId();

  return (
    <section className="app-panel flex min-h-[calc(100vh-9rem)] flex-col overflow-hidden">
      <div className="border-b border-slate-200/80 px-5 py-5 dark:border-white/[0.07] sm:px-7">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-400 text-lg font-black text-white shadow-lg shadow-blue-600/20">
            AI
          </div>
          <div>
            <p className="page-eyebrow">Personalized intelligence</p>
            <h1 className="mt-1 text-xl font-black tracking-tight text-slate-950 dark:text-white">AI Coach</h1>
            <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
              Programming and insights grounded in your real training history.
            </p>
          </div>
        </div>
      </div>
      <div className="min-h-0 flex-1 p-4 sm:p-6">
        <PlanningChatClient />
      </div>
    </section>
  );
}
