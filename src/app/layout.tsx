import type { Metadata } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import { AppNav } from "@/components/layout/nav";
import { RegisterServiceWorker } from "@/components/pwa/register-sw";
import { getCurrentUser } from "@/lib/auth/session";
import { getAppUserById } from "@/server/repositories/app-users-repo";
import { getProfileByUserId } from "@/server/repositories/profile-repo";
import "./globals.css";

export const metadata: Metadata = {
  title: "WOD Metrics",
  description: "Track workouts and personal records.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }
    ]
  }
};

type RootLayoutProps = {
  children: ReactNode;
};

export default async function RootLayout({ children }: RootLayoutProps) {
  const user = await getCurrentUser();
  let profile = null;
  let appUser = null;

  if (user) {
    try {
      [profile, appUser] = await Promise.all([
        getProfileByUserId(user.id),
        getAppUserById(user.id)
      ]);
    } catch (e) {
      console.error("[RootLayout] Failed to fetch user data:", e);
      profile = null;
      appUser = null;
    }
  }

  const hasAppShell = Boolean(user && appUser?.status === "approved");

  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className="min-h-screen text-slate-900 dark:text-slate-200">
        <Script id="theme-init" strategy="beforeInteractive">{`
          try {
            var t = localStorage.getItem('wod-theme');
            if (t !== 'light') document.documentElement.classList.add('dark');
          } catch (e) {}
        `}</Script>
        <AppNav
          user={user}
          userProfile={
            profile
              ? {
                  displayName: profile.display_name,
                  avatarUrl: profile.avatar_url
                }
              : null
          }
          isAdmin={appUser?.role === "admin"}
          isApproved={appUser?.status === "approved"}
        />
        <main
          className={`w-full px-4 py-5 sm:px-6 sm:py-7 ${
            hasAppShell
              ? "mx-auto max-w-[1440px] pb-24 lg:ml-64 lg:max-w-[calc(100%-16rem)] lg:px-8 lg:pb-8 xl:px-10"
              : "mx-auto max-w-7xl"
          }`}
        >
          {children}
        </main>
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
