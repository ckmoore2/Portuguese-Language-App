import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseConfig, supabaseSecretKey } from "./config";

export const canDeleteAccounts = (): boolean => Boolean(supabaseConfig() && supabaseSecretKey());

/** Removes the login itself. The database then deletes the learner's rows with it (users_auth_fk). */
export async function deleteLogin(userId: string): Promise<void> {
  const config = supabaseConfig();
  const secret = supabaseSecretKey();
  if (!config || !secret) throw new Error("SUPABASE_SECRET_KEY is not set");
  const admin = createClient(config.url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await admin.auth.admin.deleteUser(userId);
  // Already gone is fine: a second try should still clear the learner's rows.
  if (error && error.code !== "user_not_found") throw error;
}
