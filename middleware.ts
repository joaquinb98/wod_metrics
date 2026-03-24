import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/env";
import { isAuthRoute, isProtectedRoute } from "@/lib/auth/routes";
import type { Database } from "@/types/database";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers
    }
  });

  const { url, anonKey } = getSupabaseEnv();
  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      }
    }
  });

  const {
    data: { user }
  } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;

  const { isAdminRoute, isPendingApprovalRoute } = await import("@/lib/auth/routes");

  if (!user) {
    if (isProtectedRoute(pathname) || isAdminRoute(pathname)) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("redirectTo", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  const { data: appUser } = await supabase
    .from("app_users")
    .select("status, role")
    .eq("id", user.id)
    .maybeSingle();

  if (!appUser) {
    if (!isPendingApprovalRoute(pathname)) {
      const pendingUrl = request.nextUrl.clone();
      pendingUrl.pathname = "/pending-approval";
      pendingUrl.search = "";
      return NextResponse.redirect(pendingUrl);
    }
    return response;
  }

  if (appUser.status === "pending") {
    if (!isPendingApprovalRoute(pathname) && !isAuthRoute(pathname) && pathname !== "/auth/callback") {
      const pendingUrl = request.nextUrl.clone();
      pendingUrl.pathname = "/pending-approval";
      pendingUrl.search = "";
      return NextResponse.redirect(pendingUrl);
    }
  }

  if (appUser.status === "approved" && isAuthRoute(pathname)) {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl);
  }

  if (isAdminRoute(pathname) && appUser.role !== "admin") {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl);
  }

  if ((isProtectedRoute(pathname) || pathname === "/") && appUser.status !== "approved") {
    const pendingUrl = request.nextUrl.clone();
    pendingUrl.pathname = "/pending-approval";
    pendingUrl.search = "";
    return NextResponse.redirect(pendingUrl);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|manifest.webmanifest|sw.js).*)"]
};
