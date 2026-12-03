import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/env";

/**
 * Refreshes the Supabase session cookie for admin routes and keeps signed-out
 * visitors away from them. Pages and actions re-check admin membership on the
 * server, so this is a convenience layer, not the security boundary.
 */
export async function middleware(request: NextRequest) {
  // One address for search engines: send www.example.com to example.com.
  const host = request.headers.get("host") ?? "";
  if (host.startsWith("www.")) {
    const url = request.nextUrl.clone();
    url.host = host.slice(4);
    url.port = "";
    url.protocol = "https:";
    return NextResponse.redirect(url, 301);
  }
  if (!request.nextUrl.pathname.startsWith("/admin")) return NextResponse.next();

  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();
  const isLogin = request.nextUrl.pathname.startsWith("/admin/login");
  if (!url || !key) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isLogin) {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.search = "";
    return NextResponse.redirect(login);
  }
  return response;
}

export const config = {
  // Every page (for the www redirect), but never static files or images.
  matcher: ["/((?!_next/static|_next/image|photos/|favicon|icon|apple-icon|.*\\.(?:png|jpg|jpeg|webp|svg|ico|txt|xml|webmanifest)$).*)"],
};
