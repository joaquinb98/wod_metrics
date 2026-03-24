import { ProfileSettingsForm } from "@/components/settings/profile-settings-form";
import { requireApprovedUser } from "@/lib/auth/session";
import { getProfileByUserId } from "@/server/repositories/profile-repo";

function usernameFromEmail(email: string) {
  return email.split("@")[0]?.toLowerCase().replace(/[^a-z0-9_]/g, "_") || "user";
}

function displayNameFromEmail(email: string) {
  return email.split("@")[0] || "User";
}

export default async function SettingsPage() {
  const user = await requireApprovedUser();
  const profile = await getProfileByUserId(user.id);
  const email = user.email ?? "user@example.com";

  return (
    <section className="mx-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/65">
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Settings</h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Manage your profile details and public avatar.</p>
      <div className="mt-6">
        <ProfileSettingsForm
          email={email}
          initialUsername={profile?.username ?? usernameFromEmail(email)}
          initialDisplayName={profile?.display_name ?? displayNameFromEmail(email)}
          initialAvatarUrl={profile?.avatar_url ?? null}
        />
      </div>
    </section>
  );
}
