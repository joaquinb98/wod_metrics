"use client";

import { PendingLink } from "@/components/navigation/pending-link";
import {
  DashboardIcon,
  DumbbellIcon,
  GlobeIcon,
  PlusIcon,
  SparklesIcon
} from "@/components/ui/app-icons";
import { usePathname } from "next/navigation";
import type { ComponentType, SVGProps } from "react";

type NavItem = {
  href: "/dashboard" | "/exercises" | "/sessions/new" | "/vfuae" | "/planning";
  label: string;
  shortLabel: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  primary?: boolean;
};

const navItems: NavItem[] = [
  { href: "/dashboard", label: "Overview", shortLabel: "Home", icon: DashboardIcon },
  { href: "/exercises", label: "Exercises", shortLabel: "Exercises", icon: DumbbellIcon },
  { href: "/sessions/new", label: "Log workout", shortLabel: "Log", icon: PlusIcon, primary: true },
  { href: "/planning", label: "AI Coach", shortLabel: "Coach", icon: SparklesIcon },
  { href: "/vfuae", label: "VFUAE WODs", shortLabel: "WODs", icon: GlobeIcon }
];

type AppNavLinksProps = {
  showNavItems: boolean;
  variant?: "desktop" | "mobile" | "public";
};

function isItemActive(pathname: string, href: NavItem["href"]) {
  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppNavLinks({ showNavItems, variant = "desktop" }: AppNavLinksProps) {
  const pathname = usePathname();

  if (variant === "public") {
    return (
      <PendingLink href="/dashboard" className="inline-flex">
        <span className="flex items-center gap-3">
          <BrandMark />
        </span>
      </PendingLink>
    );
  }

  return (
    <>
      {variant === "desktop" ? (
        <PendingLink href="/dashboard" className="mb-9 inline-flex px-2">
          <span className="flex items-center gap-3">
            <BrandMark />
          </span>
        </PendingLink>
      ) : null}

      {showNavItems ? (
        <div className={variant === "desktop" ? "space-y-1.5" : "grid grid-cols-5"}>
          {navItems.map((item) => {
            const active = isItemActive(pathname, item.href);
            const Icon = item.icon;

            if (variant === "mobile") {
              return (
                <PendingLink
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`group flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium transition ${
                    active ? "text-blue-600 dark:text-cyan-300" : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <span className="flex flex-col items-center gap-1">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
                        item.primary
                          ? "bg-blue-600 text-white shadow-lg shadow-blue-600/25"
                          : active
                            ? "bg-blue-50 dark:bg-cyan-400/10"
                            : ""
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    {item.shortLabel}
                  </span>
                </PendingLink>
              );
            }

            return (
              <PendingLink
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
                }`}
                contentClassName="w-full"
              >
                <span className="flex items-center gap-3">
                  <Icon className={`h-5 w-5 shrink-0 ${active ? "text-white" : "text-slate-400 group-hover:text-current"}`} />
                  {item.label}
                </span>
              </PendingLink>
            );
          })}
        </div>
      ) : null}
    </>
  );
}

function BrandMark() {
  return (
    <>
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 text-sm font-black tracking-tight text-white shadow-lg shadow-blue-500/20">
        WM
      </span>
      <span>
        <span className="block text-sm font-black tracking-[0.16em] text-slate-950 dark:text-white">WOD METRICS</span>
        <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">Train with intent</span>
      </span>
    </>
  );
}

export function AppNavLoginLink() {
  return (
    <PendingLink
      href="/login"
      className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
    >
      Log in
    </PendingLink>
  );
}
