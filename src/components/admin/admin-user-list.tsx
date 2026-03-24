"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { approveUserAction, rejectUserAction } from "@/app/actions/admin-actions";

type AppUser = {
  id: string;
  email: string;
  name: string | null;
  provider: string;
  created_at: string;
};

type AdminUserListProps = {
  users: AppUser[];
};

export function AdminUserList({ users }: AdminUserListProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleApprove(userId: string) {
    startTransition(async () => {
      const result = await approveUserAction({ userId });
      if (result.ok) {
        router.refresh();
      }
    });
  }

  function handleReject(userId: string) {
    startTransition(async () => {
      const result = await rejectUserAction({ userId });
      if (result.ok) {
        router.refresh();
      }
    });
  }

  if (users.length === 0) {
    return (
      <p className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
        No pending users.
      </p>
    );
  }

  return (
    <ul className="mt-6 space-y-3">
      {users.map((user) => (
        <li
          key={user.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900/65"
        >
          <div>
            <p className="font-medium text-slate-900 dark:text-slate-100">{user.name ?? user.email}</p>
            <p className="text-sm text-slate-600 dark:text-slate-400">{user.email}</p>
            <p className="text-xs text-slate-500 dark:text-slate-500">Via {user.provider}</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleApprove(user.id)}
              disabled={isPending}
              className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-60"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => handleReject(user.id)}
              disabled={isPending}
              className="rounded-md border border-rose-300 px-3 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-60 dark:border-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
            >
              Reject
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
