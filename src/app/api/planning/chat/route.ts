import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAppUserById } from "@/server/repositories/app-users-repo";
import { runPlanningChat, type ChatMessage } from "@/server/planning/planning-chat";

/**
 * POST /api/planning/chat — AI coaching assistant using user's training data.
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

  const b = body as { message?: unknown; history?: unknown };
  const message = typeof b.message === "string" ? b.message.trim() : "";
  if (!message) {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }

  const history: ChatMessage[] = Array.isArray(b.history)
    ? (b.history as { role?: unknown; content?: unknown }[])
        .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
        .map((m) => ({ role: m.role as "user" | "assistant", content: m.content as string }))
    : [];

  try {
    const result = await runPlanningChat(user.id, { message, history });
    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Planning chat failed";
    const isConfig = message.includes("OPENAI_API_KEY");
    return NextResponse.json({ error: message }, { status: isConfig ? 503 : 500 });
  }
}
