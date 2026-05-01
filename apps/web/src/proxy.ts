import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "@/types/database";

const protectedAdminPath = "/admin";
const loginPath = "/login";
const aiApiPath = "/api/ai";

type CookieOptions = {
  domain?: string;
  expires?: Date;
  httpOnly?: boolean;
  maxAge?: number;
  path?: string;
  priority?: "low" | "medium" | "high";
  sameSite?: boolean | "lax" | "strict" | "none";
  secure?: boolean;
};

type CookieToSet = {
  name: string;
  value: string;
  options?: CookieOptions;
};

function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

function isAdminPath(pathname: string): boolean {
  return pathname === protectedAdminPath || pathname.startsWith(`${protectedAdminPath}/`);
}

function isAiApiPath(pathname: string): boolean {
  return pathname === aiApiPath || pathname.startsWith(`${aiApiPath}/`);
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));

          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          });

          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (pathname === loginPath && user) {
    return NextResponse.redirect(new URL(protectedAdminPath, request.url));
  }

  if (isAdminPath(pathname)) {
    if (!user) {
      return NextResponse.redirect(new URL(loginPath, request.url));
    }

    const userEmail = user.email?.toLowerCase();
    const adminEmails = getAdminEmails();

    if (!userEmail || !adminEmails.includes(userEmail)) {
      return new NextResponse("Хандах эрхгүй байна", { status: 403 });
    }
  }

  if (isAiApiPath(pathname) && user) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-user-id", user.id);

    response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  }

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/login", "/api/ai/:path*"],
};
