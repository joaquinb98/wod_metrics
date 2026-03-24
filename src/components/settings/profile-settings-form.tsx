"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateProfileAction } from "@/app/actions/profile-actions";

type ProfileSettingsFormProps = {
  email: string;
  initialUsername: string;
  initialDisplayName: string;
  initialAvatarUrl: string | null;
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

export function ProfileSettingsForm({
  email,
  initialUsername,
  initialDisplayName,
  initialAvatarUrl
}: ProfileSettingsFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [username, setUsername] = useState(initialUsername);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const previewUrl = useMemo(() => {
    if (!avatarFile) {
      return initialAvatarUrl;
    }

    return URL.createObjectURL(avatarFile);
  }, [avatarFile, initialAvatarUrl]);

  useEffect(() => {
    if (!avatarFile || !previewUrl || previewUrl === initialAvatarUrl) {
      return;
    }

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [avatarFile, initialAvatarUrl, previewUrl]);

  const initials = initialsFromName(displayName || email);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const formData = new FormData();
    formData.set("username", username.trim().toLowerCase());
    formData.set("displayName", displayName.trim());
    if (avatarFile) {
      formData.set("avatar", avatarFile);
    }

    startTransition(async () => {
      const result = await updateProfileAction(formData);

      if (!result.ok) {
        setErrorMessage(result.error.message);
        return;
      }

      setSuccessMessage(result.data.message);
      setAvatarFile(null);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full bg-slate-200 shadow-sm ring-1 ring-slate-300 dark:bg-slate-700 dark:ring-slate-600">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="Profile avatar" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xl font-semibold text-slate-700 dark:text-slate-200">
              {initials}
            </div>
          )}
        </div>

        <label className="block text-sm text-slate-700 dark:text-slate-300">
          <span className="mb-1 block">Profile photo</span>
          <input
            type="file"
            accept="image/*"
            onChange={(event) => setAvatarFile(event.target.files?.[0] ?? null)}
            className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-slate-700 hover:file:bg-slate-200 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:file:bg-slate-800 dark:file:text-slate-200 dark:hover:file:bg-slate-700"
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm text-slate-700 dark:text-slate-300">Username</span>
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-blue-500 transition focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          placeholder="your_username"
          required
          minLength={3}
          maxLength={30}
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm text-slate-700 dark:text-slate-300">Display name</span>
        <input
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-blue-500 transition focus:ring-2 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          placeholder="Your name"
          required
          minLength={1}
          maxLength={60}
        />
      </label>

      {errorMessage ? (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
          {errorMessage}
        </p>
      ) : null}

      {successMessage ? (
        <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
          {successMessage}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
