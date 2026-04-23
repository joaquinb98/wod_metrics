"use client";

import { PendingLink } from "@/components/navigation/pending-link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { signOutAction } from "@/app/actions/auth-actions";

type UserMenuProps = {
  email: string | null | undefined;
  displayName: string | null;
  avatarUrl: string | null;
};

function initialsFromName(value: string) {
  const parts = value
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) {
    return "U";
  }

  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function UserMenu({ email, displayName, avatarUrl }: UserMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const menuRef = useRef<HTMLDivElement>(null);
  const label = displayName ?? email ?? "User";
  const initials = useMemo(() => initialsFromName(label), [label]);

  useEffect(() => {
    function onDocumentClick(event: MouseEvent) {
      if (!menuRef.current) {
        return;
      }

      if (!menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", onDocumentClick);
    return () => document.removeEventListener("mousedown", onDocumentClick);
  }, []);

  function handleSignOut() {
    startTransition(async () => {
      const result = await signOutAction();
      router.push(result.ok ? result.data.redirectTo : "/login");
      router.refresh();
    });
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="h-9 w-9 overflow-hidden rounded-full bg-slate-200 shadow-sm ring-1 ring-slate-300 transition hover:brightness-95 dark:bg-slate-700 dark:ring-slate-600"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open user menu"
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="User avatar" className="h-full w-full object-cover" />
        ) : (
          <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{initials}</span>
        )}
      </button>

      {open ? (
        <div className="absolute right-0 z-40 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <p className="truncate px-3 py-2 text-xs text-slate-500 dark:text-slate-400">{email}</p>
          <PendingLink
            href="/profile"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            contentClassName="w-full"
          >
            Profile
          </PendingLink>
          <PendingLink
            href="/settings"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            contentClassName="w-full"
          >
            Settings
          </PendingLink>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={isPending}
            className="mt-1 block w-full rounded-lg px-3 py-2 text-left text-sm text-rose-600 hover:bg-rose-50 disabled:opacity-60 dark:text-rose-300 dark:hover:bg-rose-950/40"
          >
            {isPending ? "Signing out..." : "Sign out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
