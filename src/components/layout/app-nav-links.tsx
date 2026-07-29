"use client";

import { PendingLink } from "@/components/navigation/pending-link";

const navItems = [
  { href: "/exercises" as const, label: "Exercises" },
  { href: "/sessions/new" as const, label: "Session Entry" },
  { href: "/vfuae" as const, label: "VFUAE" },
  { href: "/planning" as const, label: "Planning" }
];

const linkClass =
  "rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100";

const logoClass =
  "mr-4 text-sm font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200";

type AppNavLinksProps = {
  showNavItems: boolean;
};

export function AppNavLinks({ showNavItems }: AppNavLinksProps) {
  return (
    <>
      <PendingLink href="/dashboard" className={logoClass}>
        WOD Metrics
      </PendingLink>
      {showNavItems
        ? navItems.map((item) => (
            <PendingLink key={item.href} href={item.href} className={linkClass}>
              {item.label}
            </PendingLink>
          ))
        : null}
    </>
  );
}

export function AppNavLoginLink() {
  return (
    <PendingLink href="/login" className={linkClass}>
      Log in
    </PendingLink>
  );
}
