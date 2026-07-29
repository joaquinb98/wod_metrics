const AUTH_ROUTES = ["/login"] as const;
const PROTECTED_ROUTE_PREFIXES = ["/dashboard", "/exercises", "/sessions", "/settings", "/profile", "/vfuae"] as const;
const ADMIN_ROUTE_PREFIXES = ["/admin"] as const;
const PENDING_ROUTE = "/pending-approval" as const;

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => matchesPrefix(pathname, route));
}

export function isProtectedRoute(pathname: string): boolean {
  if (pathname === "/") {
    return true;
  }

  return PROTECTED_ROUTE_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isAdminRoute(pathname: string): boolean {
  return ADMIN_ROUTE_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isPendingApprovalRoute(pathname: string): boolean {
  return pathname === PENDING_ROUTE;
}
