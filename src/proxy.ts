import { jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale } from "@/lib/types";

const SESSION_COOKIE = "arrels_session";

async function hasValidSession(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const secret = process.env.SESSION_SECRET;
  if (!token || !secret) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"] });
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The guide lives under a language prefix. Send the bare address to Spanish.
  if (pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = `/${defaultLocale}`;
    return NextResponse.redirect(url);
  }

  // Early redirect for the back office. This is a convenience, not the guard:
  // every page and Server Action still calls requireStaff().
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    if (!(await hasValidSession(request))) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/admin/:path*"],
};
