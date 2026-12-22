import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { isLocalMode, supabaseConfig } from "./config";

const LOCAL_USER_ID = "00000000-0000-4000-8000-000000000001";

export async function supabaseServer() {
  const config = supabaseConfig();
  if (!config) return null;
  const store = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (updates) => {
        try {
          for (const { name, value, options } of updates) store.set(name, value, options);
        } catch {
          // Server Components can't write cookies; src/proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/** The only source of user ids. Never accept one from a request body. */
export async function getUserId(): Promise<string | null> {
  await connection(); // anything that depends on the user must render per request, never at build time
  if (isLocalMode()) return LOCAL_USER_ID;
  const supabase = await supabaseServer();
  if (!supabase) throw new Error("Supabase is not configured. See README, “Connect Supabase”.");
  // getUser() checks the token with Supabase; getSession() would trust the cookie.
  const { data, error } = await supabase.auth.getUser();
  return error ? null : data.user.id;
}
