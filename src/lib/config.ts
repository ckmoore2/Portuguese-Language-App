import "server-only";
import { z } from "zod";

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

export interface OwnerDetails {
  legalName: string;
  address: string;
  email: string;
  /** Company registration and tax numbers, if there are any. */
  registration: string | null;
}

/** Who runs the app. The privacy notice must name them, so sign-ups stay closed until this is filled in. */
export function ownerDetails(): OwnerDetails | null {
  const legalName = process.env.OWNER_LEGAL_NAME?.trim();
  const address = process.env.OWNER_ADDRESS?.trim();
  const email = process.env.OWNER_EMAIL?.trim();
  if (!legalName || !address || !email || !z.email().safeParse(email).success) return null;
  return { legalName, address, email, registration: process.env.OWNER_REGISTRATION?.trim() || null };
}

/** Can delete accounts, so it must never reach the browser. */
export const supabaseSecretKey = (): string | null => process.env.SUPABASE_SECRET_KEY || null;
