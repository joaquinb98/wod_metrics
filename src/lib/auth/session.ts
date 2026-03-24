import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAppUserById } from "@/server/repositories/app-users-repo";
import { UnauthorizedError } from "@/server/errors";

export async function getCurrentSession() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    return null;
  }

  return data.session;
}

export async function getCurrentUser() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    return null;
  }

  return data.user;
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export async function requireUserId() {
  const user = await requireUser();
  return user.id;
}

/** Requires an approved app user. Redirects to /pending-approval if status is pending or rejected. */
export async function requireApprovedUser() {
  const user = await requireUser();
  const appUser = await getAppUserById(user.id);

  if (!appUser || appUser.status !== "approved") {
    redirect("/pending-approval");
  }

  return user;
}

/** Like requireUserId but enforces approved status. Use for protected pages. */
export async function requireApprovedUserId() {
  const user = await requireApprovedUser();
  return user.id;
}

/** For server actions. Throws if not logged in or if app user status is not approved. */
export async function requireApprovedActionUserId() {
  const user = await getCurrentUser();

  if (!user) {
    throw new UnauthorizedError("You must be logged in to perform this action.", { code: "AUTH_REQUIRED" });
  }

  const appUser = await getAppUserById(user.id);

  if (!appUser || appUser.status !== "approved") {
    throw new UnauthorizedError("Your account is pending approval. Please wait for an administrator to approve your access.", {
      code: "PENDING_APPROVAL"
    });
  }

  return user.id;
}

/** For server actions that require an approved admin (e.g. bulk data import/export). */
export async function requireAdminActionUserId(): Promise<string> {
  const user = await getCurrentUser();

  if (!user) {
    throw new UnauthorizedError("You must be logged in to perform this action.", { code: "AUTH_REQUIRED" });
  }

  const appUser = await getAppUserById(user.id);

  if (!appUser || appUser.status !== "approved") {
    throw new UnauthorizedError("Your account is pending approval. Please wait for an administrator to approve your access.", {
      code: "PENDING_APPROVAL"
    });
  }

  if (appUser.role !== "admin") {
    throw new UnauthorizedError("Admin access is required for this action.", { code: "ADMIN_REQUIRED" });
  }

  return user.id;
}

export async function requireActionUserId() {
  const user = await getCurrentUser();

  if (!user) {
    throw new UnauthorizedError("You must be logged in to perform this action.", { code: "AUTH_REQUIRED" });
  }

  return user.id;
}

export async function requireAdminUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const appUser = await getAppUserById(user.id);

  if (!appUser || appUser.role !== "admin") {
    redirect("/dashboard");
  }

  return appUser;
}
