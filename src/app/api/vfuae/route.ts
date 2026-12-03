import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fetchVfuaeWodPageHtml } from "@/lib/vfuae/fetch-vfuae";
import { filterVfuaeEntries, getDistinctVfuaeValues, parseVfuaeWodHtml } from "@/lib/vfuae/parse-wod-page";
import { getAppUserById } from "@/server/repositories/app-users-repo";

/**
 * GET /api/vfuae — distinct programs, locations, and dates. When one or more
 * filters are provided, returns matching WOD entries.
 */
export async function GET(request: Request) {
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

  let html: string;
  try {
    html = await fetchVfuaeWodPageHtml();
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to fetch VFUAE page";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const all = parseVfuaeWodHtml(html);
  const { programs, locations, dates } = getDistinctVfuaeValues(all);

  const { searchParams } = new URL(request.url);
  const program = searchParams.get("program")?.trim() ?? "";
  const location = searchParams.get("location")?.trim() ?? "";
  const date = searchParams.get("date")?.trim() ?? "";
  const includeAll = searchParams.get("all") === "1";

  const hasFilters = program.length > 0 || location.length > 0 || date.length > 0;
  const entries = includeAll ? all : hasFilters ? filterVfuaeEntries(all, { program, location, date }) : [];

  return NextResponse.json({
    totalBlocks: all.length,
    programs,
    locations,
    dates,
    entries
  });
}
