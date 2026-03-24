import Link from "next/link";
import { requireApprovedUser } from "@/lib/auth/session";
import { getProfileByUserId } from "@/server/repositories/profile-repo";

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

export default async function ProfilePage() {
  const user = await requireApprovedUser();
  const profile = await getProfileByUserId(user.id);
  const name = profile?.display_name ?? user.email?.split("@")[0] ?? "User";
  const avatarUrl = profile?.avatar_url ?? null;
  const username = profile?.username ?? "not-set";

  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/65">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Profile</h1>
      <div className="mt-6 flex items-center gap-4">
        <div className="h-16 w-16 overflow-hidden rounded-full bg-slate-200 ring-1 ring-slate-300 dark:bg-slate-700 dark:ring-slate-600">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt={`${name} avatar`} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-lg font-semibold text-slate-700 dark:text-slate-200">
              {initialsFromName(name)}
            </div>
          )}
        </div>
        <div>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{name}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">@{username}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">{user.email}</p>
        </div>
      </div>
      <Link
        href="/settings"
        className="mt-6 inline-block rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
      >
        Edit settings
      </Link>
    </section>
  );
}
