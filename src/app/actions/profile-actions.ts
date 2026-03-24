"use server";

import { z } from "zod";
import { type ActionResult, failureResult, successResult } from "@/app/actions/action-result";
import { requireApprovedActionUserId } from "@/lib/auth/session";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { upsertProfile } from "@/server/repositories/profile-repo";

const profileSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[a-z0-9_]+$/, "Username can only contain lowercase letters, numbers, and underscores."),
  displayName: z.string().trim().min(1).max(60)
});

function getFileExtension(filename: string) {
  const parts = filename.split(".");
  const extension = parts.at(-1);
  return extension ? extension.toLowerCase() : "jpg";
}

export async function updateProfileAction(formData: FormData): Promise<ActionResult<{ message: string }>> {
  try {
    const userId = await requireApprovedActionUserId();
    const parsed = profileSchema.safeParse({
      username: formData.get("username"),
      displayName: formData.get("displayName")
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return {
        ok: false,
        error: {
          message: firstIssue?.message ?? "Invalid input.",
          code: "VALIDATION_ERROR"
        }
      };
    }

    const supabase = await createSupabaseServerClient();
    const avatar = formData.get("avatar");
    let avatarUrl: string | null | undefined;

    if (avatar instanceof File && avatar.size > 0) {
      const extension = getFileExtension(avatar.name);
      const path = `${userId}/avatar.${extension}`;

      const { error: uploadError } = await supabase.storage.from("avatars").upload(path, avatar, {
        upsert: true,
        contentType: avatar.type || undefined
      });

      if (uploadError) {
        return {
          ok: false,
          error: {
            message: uploadError.message,
            code: "AVATAR_UPLOAD_FAILED"
          }
        };
      }

      const { data: publicData } = supabase.storage.from("avatars").getPublicUrl(path);
      avatarUrl = publicData.publicUrl;
    }

    const { error: authUpdateError } = await supabase.auth.updateUser({
      data: {
        username: parsed.data.username,
        display_name: parsed.data.displayName,
        ...(avatarUrl ? { avatar_url: avatarUrl } : {})
      }
    });

    if (authUpdateError) {
      return {
        ok: false,
        error: {
          message: authUpdateError.message,
          code: "AUTH_PROFILE_UPDATE_FAILED"
        }
      };
    }

    await upsertProfile(userId, {
      username: parsed.data.username,
      display_name: parsed.data.displayName,
      ...(avatarUrl ? { avatar_url: avatarUrl } : {})
    });

    return successResult({
      message: "Profile updated."
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "cause" in error &&
      typeof (error as { cause?: unknown }).cause === "object" &&
      (error as { cause?: { code?: string } }).cause?.code === "23505"
    ) {
      return {
        ok: false,
        error: {
          message: "That username is already in use.",
          code: "USERNAME_TAKEN"
        }
      };
    }

    return failureResult(error);
  }
}
