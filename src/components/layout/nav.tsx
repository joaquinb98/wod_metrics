import Link from "next/link";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import type { User } from "@supabase/supabase-js";

const navItems = [
  { href: "/exercises", label: "Exercises" },
  { href: "/sessions/new", label: "Session Entry" }
];

type AppNavProps = {
  user: User | null;
  userProfile: {
    displayName: string | null;
    avatarUrl: string | null;
  } | null;
  isAdmin?: boolean;
  isApproved?: boolean;
};

export function AppNav({ user, userProfile, isAdmin, isApproved }: AppNavProps) {
  const showNavItems = user && isApproved;

  return (
    <nav className="border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-700/60 dark:bg-slate-900/70">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-3 sm:px-6">
        <Link href="/dashboard" className="mr-4 text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">
          WOD Metrics
        </Link>
        {showNavItems
          ? navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                {item.label}
              </Link>
            ))
          : null}
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <UserMenu email={user.email} displayName={userProfile?.displayName ?? null} avatarUrl={userProfile?.avatarUrl ?? null} />
          ) : (
            <Link
              href="/login"
              className="rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              Log in
            </Link>
          )}
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
