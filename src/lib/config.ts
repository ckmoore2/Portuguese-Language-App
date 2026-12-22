import "server-only";

const supabaseUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = () => process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function supabaseConfig(): { url: string; key: string } | null {
  const url = supabaseUrl();
  const key = supabaseKey();
  return url && key ? { url, key } : null;
}

/**
 * Local mode: one built-in learner and a file database, no sign-in.
 * Never available in a production build, so a missing env var can't switch off authentication.
 */
export function isLocalMode(): boolean {
  return process.env.NODE_ENV !== "production" && !supabaseConfig() && !process.env.DATABASE_URL;
}
