import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAppUserById } from "@/server/repositories/app-users-repo";
import { runPlanningChat, type ChatMessage } from "@/server/planning/planning-chat";
import {
  ALLOWED_WORKOUT_IMAGE_MIME,
  MAX_WORKOUT_IMAGE_BASE64_CHARS,
  type PlanningChatImage,
  type WorkoutImageMime
} from "@/server/planning/plan-log-parse";

/**
 * POST /api/planning/chat — AI coaching assistant using user's training data.
 * Optional `image: { mimeType, base64 }` for run screenshots or CrossFit whiteboard photos.
 * Requires OPENAI_API_KEY (503 if missing).
 */
export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  const appUser = await getAppUserById(user.id);
  if (!appUser || appUser.status !== "approved") {
    return NextResponse.json({ error: "Not approved" }, { status: 403 });
  }

  if (!process.env.OPENAI_API_KEY?.trim()) {
    return NextResponse.json(
      { error: "Planning assistant is disabled: set OPENAI_API_KEY on the server." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const b = body as { message?: unknown; history?: unknown; image?: unknown };
  const message = typeof b.message === "string" ? b.message.trim() : "";

  let image: PlanningChatImage | undefined;
  if (b.image != null && typeof b.image === "object") {
    const img = b.image as { mimeType?: unknown; base64?: unknown };
    const mimeType = typeof img.mimeType === "string" ? img.mimeType : "";
    const base64 = typeof img.base64 === "string" ? img.base64.replace(/\s/g, "") : "";
    if (!ALLOWED_WORKOUT_IMAGE_MIME.includes(mimeType as WorkoutImageMime)) {
      return NextResponse.json(
        { error: "Unsupported image type. Use JPEG, PNG, WEBP, or GIF." },
        { status: 400 }
      );
    }
    if (!base64 || base64.length > MAX_WORKOUT_IMAGE_BASE64_CHARS) {
      return NextResponse.json(
        { error: "Image is missing or too large (max ~2.5 MB)." },
        { status: 400 }
      );
    }
    image = { mimeType: mimeType as WorkoutImageMime, base64 };
  }

  if (!message && !image) {
    return NextResponse.json({ error: "message or image is required" }, { status: 400 });
  }

  const history: ChatMessage[] = Array.isArray(b.history)
    ? (b.history as { role?: unknown; content?: unknown }[])
        .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .map((m) => ({ role: m.role as "user" | "assistant", content: m.content as string }))
    : [];

  try {
    const result = await runPlanningChat(user.id, {
      message:
        message ||
        "Please extract any completed workout (run summary or CrossFit whiteboard) from this image.",
      history,
      image
    });
    return NextResponse.json(result);
  } catch (e) {
    const errMessage = e instanceof Error ? e.message : "Planning chat failed";
    const isConfig = errMessage.includes("OPENAI_API_KEY");
    return NextResponse.json({ error: errMessage }, { status: isConfig ? 503 : 500 });
  }
}
