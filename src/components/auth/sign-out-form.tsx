import { redirect } from "next/navigation";
import { signOutAction } from "@/app/actions/auth-actions";

export function SignOutForm() {
  async function handleSignOut() {
    "use server";

    const result = await signOutAction();
    redirect(result.ok ? result.data.redirectTo : "/login");
  }

  return (
    <form action={handleSignOut}>
      <button
        type="submit"
        className="rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
      >
        Sign out
      </button>
    </form>
  );
}
