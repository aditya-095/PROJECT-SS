import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isAuthPage = pathname === "/login" || pathname === "/signup";
  const isDashboard = pathname.startsWith("/dashboard");
  const isOwnerOnly =
    pathname.startsWith("/dashboard/owner") ||
    pathname.startsWith("/listings/new") ||
    /^\/listings\/[^/]+\/edit$/.test(pathname);
  const isTenantOnly = pathname.startsWith("/dashboard/tenant");

  if (isDashboard || isOwnerOnly) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (isOwnerOnly && session.role !== "OWNER") {
      return NextResponse.redirect(new URL("/dashboard/tenant", request.url));
    }
    if (isTenantOnly && session.role !== "TENANT") {
      return NextResponse.redirect(new URL("/dashboard/owner", request.url));
    }
  }

  if (isAuthPage && session) {
    const dest =
      session.role === "OWNER" ? "/dashboard/owner" : "/dashboard/tenant";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/listings/new",
    "/listings/:id/edit",
    "/login",
    "/signup",
  ],
};
