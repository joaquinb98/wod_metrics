import { redirect } from "next/navigation";
import { requireAdminUser } from "@/lib/auth/session";
import { listPendingAppUsers } from "@/server/repositories/app-users-repo";
import { AdminUserList } from "@/components/admin/admin-user-list";

export default async function AdminUsersPage() {
  await requireAdminUser();

  const pendingUsers = await listPendingAppUsers();

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Admin – Pending users</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Review and approve or reject new user registrations.
      </p>
      <AdminUserList users={pendingUsers} />
    </div>
  );
}
