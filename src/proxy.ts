import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { AppRole } from "@/types/database";

const PROTECTED_PREFIXES = [
  "/admin",
  "/staff",
  "/fulfilment",
  "/shop/checkout",
  "/shop/orders",
  "/shop/profile",
];

function getDefaultHome(role: AppRole): string {
  switch (role) {
    case "ADMIN":
      return "/admin/dashboard";
    case "STAFF_GRN":
      return "/staff/grn";
    case "STAFF_FULFILMENT":
      return "/fulfilment/orders";
    default:
      return "/shop";
  }
}

export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (isProtected && !user) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && (pathname.startsWith("/admin") || pathname.startsWith("/staff") || pathname.startsWith("/fulfilment"))) {
    const { data: roleRow } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    const role: AppRole =
      (roleRow?.role as AppRole) ||
      "CUSTOMER";

    if (pathname.startsWith("/admin") && role !== "ADMIN") {
      return NextResponse.redirect(new URL(getDefaultHome(role), request.url));
    }
    if (pathname.startsWith("/staff") && role !== "STAFF_GRN" && role !== "ADMIN") {
      return NextResponse.redirect(new URL(getDefaultHome(role), request.url));
    }
    if (
      pathname.startsWith("/fulfilment") &&
      role !== "STAFF_FULFILMENT" &&
      role !== "ADMIN"
    ) {
      return NextResponse.redirect(new URL(getDefaultHome(role), request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
