import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  // One known page, never an address taken from the link: that would let a link send people anywhere.
  const next = url.searchParams.get("next") === "reset" ? "/reset-password" : "/";
  const supabase = await supabaseServer();
  if (code && supabase) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, url.origin));
  }
  return NextResponse.redirect(new URL("/login?error=link", url.origin));
}
