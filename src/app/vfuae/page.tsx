import { VfuaeWodClient } from "@/components/vfuae/vfuae-wod-client";
import { requireApprovedUserId } from "@/lib/auth/session";

export default async function VfuaePage() {
  await requireApprovedUserId();

  return (
    <section className="space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/65 dark:shadow-[0_18px_45px_rgba(15,23,42,0.45)] dark:ring-slate-700/50">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">VFUAE</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">Browse WODs from Vogue Fitness UAE (vfuae.com).</p>
      </div>
      <VfuaeWodClient />
    </section>
  );
}
