import { AppNavLinks, AppNavLoginLink } from "@/components/layout/app-nav-links";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import type { User } from "@supabase/supabase-js";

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
        <AppNavLinks showNavItems={!!showNavItems} />
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <UserMenu email={user.email} displayName={userProfile?.displayName ?? null} avatarUrl={userProfile?.avatarUrl ?? null} />
          ) : (
            <AppNavLoginLink />
          )}
          <ThemeToggle />
        </div>
      </div>
    </nav>
  );
}
