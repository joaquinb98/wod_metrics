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

  if (!showNavItems) {
    return (
      <nav className="border-b border-slate-200/80 bg-white/80 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#090f1d]/80">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-2 px-4 py-3 sm:px-6">
          <AppNavLinks showNavItems={false} variant="public" />
          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <UserMenu
                email={user.email}
                displayName={userProfile?.displayName ?? null}
                avatarUrl={userProfile?.avatarUrl ?? null}
              />
            ) : (
              <AppNavLoginLink />
            )}
            <ThemeToggle />
          </div>
        </div>
      </nav>
    );
  }

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200/80 bg-white/90 px-4 py-5 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#090f1d]/90 lg:flex">
        <AppNavLinks showNavItems variant="desktop" />

        <div className="mt-auto space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">Appearance</span>
            <ThemeToggle />
          </div>
          <UserMenu
            email={user.email}
            displayName={userProfile?.displayName ?? null}
            avatarUrl={userProfile?.avatarUrl ?? null}
            showLabel
          />
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center border-b border-slate-200/80 bg-white/80 px-4 py-3 backdrop-blur-xl dark:border-white/[0.07] dark:bg-[#090f1d]/80 lg:hidden">
        <AppNavLinks showNavItems={false} variant="public" />
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <UserMenu
            email={user.email}
            displayName={userProfile?.displayName ?? null}
            avatarUrl={userProfile?.avatarUrl ?? null}
          />
        </div>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#090f1d]/95 lg:hidden">
        <AppNavLinks showNavItems variant="mobile" />
      </nav>
    </>
  );
}
