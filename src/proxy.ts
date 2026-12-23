import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { KEEP_COOKIE, sessionLifetime } from "@/lib/auth-cookies";

/** Keeps the Supabase session cookie fresh. Access checks live in pages, routes and actions. */
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const pathname = request.nextUrl.pathname;
  if (process.env.NODE_ENV === "production" && (!url || !key || !process.env.DATABASE_URL)) {
    const publicPages = ["/privacy", "/terms", "/accessibility", "/sources", "/manifest.webmanifest"];
    if (publicPages.includes(pathname) && ["GET", "HEAD"].includes(request.method)) return NextResponse.next();
    const message = "Mercury 3 Nine is temporarily unavailable. Please try again later.";
    const options = { status: 503, headers: { "Cache-Control": "no-store" } };
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "unavailable", message }, options);
    return new NextResponse(
      `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Mercury 3 Nine | Temporarily unavailable</title>
      <main style="font:1.2rem/1.6 system-ui;color:#17453b;max-width:34rem;margin:12vh auto;padding:1rem">
      <h1>Mercury 3 Nine</h1><p>Learning and sign-in are temporarily unavailable. Please try again later.</p>
      <nav><a href="/sources">Learning resources</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/accessibility">Accessibility</a></nav></main></html>`,
      { ...options, headers: { ...options.headers, "Content-Type": "text/html; charset=utf-8" } },
    );
  }
  let response = NextResponse.next({ request });
  if (!url || !key) return response;

  const keep = request.cookies.get(KEEP_COOKIE)?.value === "1";
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (updates) => {
        for (const { name, value } of updates) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of updates) response.cookies.set(name, value, sessionLifetime(options, keep));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:svg|png|ico|woff2)$).*)"],
};
