import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAuthEnv, getSupabaseEnv } from "@/lib/env";
import { seedDefaultExercisesForUser } from "@/server/seed-default-exercises";
import type { Database } from "@/types/database";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const { appUrl } = getAuthEnv();
  const { url, anonKey } = getSupabaseEnv();

  if (code) {
    const cookieStore = await cookies();
    const supabase = createServerClient<Database>(url, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Route handlers can set cookies
          }
        }
      }
    });

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const user = data.user;
      const identity = user.identities?.[0];
      const provider = identity?.provider ?? (user.app_metadata?.provider as string) ?? "google";
      const providerId = identity?.id ?? user.id;

      const { data: existing } = await supabase
        .from("app_users")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();

      if (!existing) {
        const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();
        const isFirstAdmin = adminEmail && (user.email?.toLowerCase() ?? "") === adminEmail;

        await supabase.from("app_users").insert({
          id: user.id,
          email: user.email ?? "",
          name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? null,
          provider,
          provider_id: providerId,
          status: isFirstAdmin ? "approved" : "pending",
          role: isFirstAdmin ? "admin" : "user"
        });

        await seedDefaultExercisesForUser(supabase, user.id);
      }
    }
  }

  const redirectTo = requestUrl.searchParams.get("redirectTo") ?? "/dashboard";
  const target = redirectTo.startsWith("/") ? `${appUrl}${redirectTo}` : `${appUrl}/dashboard`;
  return NextResponse.redirect(target);
}
