import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAppUserById } from "@/server/repositories/app-users-repo";
import { analyzeWodLoadsForUser } from "@/server/vfuae/wod-load-analyze";

/**
 * POST /api/vfuae/analyze — LLM: detect %1RM lines + match to user exercises; server computes kg from best PR 1RM when possible.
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
      { error: "Weight suggestions are disabled: set OPENAI_API_KEY on the server." },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const wodText = typeof (body as { wodText?: unknown })?.wodText === "string" ? (body as { wodText: string }).wodText : "";
  if (!wodText.trim()) {
    return NextResponse.json({ error: "wodText is required" }, { status: 400 });
  }

  try {
    const result = await analyzeWodLoadsForUser(user.id, wodText);
    return NextResponse.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Analysis failed";
    const isConfig = message.includes("OPENAI_API_KEY");
    return NextResponse.json({ error: message }, { status: isConfig ? 503 : 500 });
  }
}
