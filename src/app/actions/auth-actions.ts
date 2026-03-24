"use server";

import { type ActionResult, failureResult, successResult } from "@/app/actions/action-result";
import { getAppUrlForAuth } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function signInWithGoogleAction(): Promise<ActionResult<{ url: string }>> {
  try {
    const supabase = await createSupabaseServerClient();
    const appUrl = await getAppUrlForAuth();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${appUrl}/auth/callback`,
        queryParams: {
          access_type: "offline",
          prompt: "consent"
        }
      }
    });

    if (error) {
      return {
        ok: false,
        error: {
          message: error.message,
          code: "AUTH_OAUTH_FAILED"
        }
      };
    }

    if (!data.url) {
      return {
        ok: false,
        error: {
          message: "OAuth URL could not be generated.",
          code: "AUTH_OAUTH_FAILED"
        }
      };
    }

    return successResult({ url: data.url });
  } catch (error) {
    return failureResult(error);
  }
}

export async function signOutAction(): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });

    if (error) {
      return {
        ok: false,
        error: {
          message: error.message,
          code: "AUTH_SIGNOUT_FAILED"
        }
      };
    }

    return successResult({ redirectTo: "/login" });
  } catch (error) {
    return failureResult(error);
  }
}
