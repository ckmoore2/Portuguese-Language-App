import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { KEEP_COOKIE, sessionLifetime } from "./auth-cookies";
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
          const keep = store.get(KEEP_COOKIE)?.value === "1";
          for (const { name, value, options } of updates) store.set(name, value, sessionLifetime(options, keep));
        } catch {
          // Server Components can't write cookies; src/proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

export interface Account {
  id: string;
  /** Null in local mode, which has no accounts. */
  email: string | null;
}

export async function getAccount(): Promise<Account | null> {
  await connection(); // anything that depends on the user must render per request, never at build time
  if (isLocalMode()) return { id: LOCAL_USER_ID, email: null };
  const supabase = await supabaseServer();
  if (!supabase) throw new Error("Supabase is not configured. See README, “Connect Supabase”.");
  // getUser() checks the token with Supabase; getSession() would trust the cookie.
  const { data, error } = await supabase.auth.getUser();
  return error ? null : { id: data.user.id, email: data.user.email ?? null };
}

/** The only source of user ids. Never accept one from a request body. */
export async function getUserId(): Promise<string | null> {
  return (await getAccount())?.id ?? null;
}
