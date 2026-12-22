"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { deleteLogin } from "@/lib/account";
import { allow } from "@/lib/api/guard";
import { getAccount, supabaseServer } from "@/lib/auth";
import { KEEP_COOKIE, KEEP_SECONDS } from "@/lib/auth-cookies";
import { ownerDetails } from "@/lib/config";
import { MIN_PASSWORD, TERMS_VERSION } from "@/lib/content/legal";
import { getDb } from "@/lib/db/client";
import { deleteLearner } from "@/lib/db/repo";

export interface FormState {
  message: string;
  ok?: boolean;
}

const NOT_SET_UP: FormState = { message: "Accounts aren't set up on this server." };
const TOO_MANY: FormState = { message: "Too many tries. Wait a minute and try again." };
const BAD_EMAIL: FormState = { message: "Enter a full email address, like maya@example.com." };
const TRIES_PER_MINUTE = 6;

const emailSchema = z.email().max(254).transform((email) => email.toLowerCase());
/** Long beats complicated. 72 bytes is the most that bcrypt, which Supabase uses, reads. */
const passwordSchema = z
  .string()
  .min(MIN_PASSWORD, `Use at least ${MIN_PASSWORD} characters.`)
  .refine((password) => new TextEncoder().encode(password).length <= 72, "That password is too long. Use up to 72 characters.");

/** A fixed site URL: building this from the Host header would let an attacker redirect sign-in links. */
const callbackUrl = (next?: "reset") =>
  `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback${next ? `?next=${next}` : ""}`;

async function rememberDevice(keep: boolean) {
  const store = await cookies();
  if (keep) {
    store.set(KEEP_COOKIE, "1", { maxAge: KEEP_SECONDS, httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
  } else store.delete(KEEP_COOKIE);
}

export async function logIn(_: FormState | null, form: FormData): Promise<FormState> {
  const email = emailSchema.safeParse(form.get("email"));
  if (!email.success) return BAD_EMAIL;
  const password = z.string().min(1).max(200).safeParse(form.get("password"));
  if (!password.success) return { message: "Enter your password." };
  const supabase = await supabaseServer();
  if (!supabase) return NOT_SET_UP;
  if (!allow(`login:${email.data}`, TRIES_PER_MINUTE)) return TOO_MANY;
  await rememberDevice(form.get("keep") === "on"); // before signing in, so it applies to the cookies set next
  const { error } = await supabase.auth.signInWithPassword({ email: email.data, password: password.data });
  if (error) {
    if (error.code === "email_not_confirmed") return { message: "Confirm your email first. Look for our message in your inbox." };
    if (error.status === 429) return TOO_MANY;
    if (error.code !== "invalid_credentials") console.error("Login failed", error.code, error.message);
    // The same words for a wrong email and a wrong password, so nobody can test who has an account.
    return { message: error.code === "invalid_credentials" ? "That email and password don't match." : "You couldn't be logged in. Try again." };
  }
  redirect("/");
}

export async function signUp(_: FormState | null, form: FormData): Promise<FormState> {
  const email = emailSchema.safeParse(form.get("email"));
  if (!email.success) return BAD_EMAIL;
  const password = passwordSchema.safeParse(form.get("password"));
  if (!password.success) return { message: password.error.issues[0].message };
  if (form.get("adult") !== "on") return { message: "You need to be 18 or older to have an account." };
  if (form.get("terms") !== "on") return { message: "Agree to the terms to create an account." };
  const supabase = await supabaseServer();
  if (!supabase) return NOT_SET_UP;
  if (!ownerDetails()) return { message: "Sign-ups aren't open yet." };
  if (!allow(`signup:${email.data}`, TRIES_PER_MINUTE)) return TOO_MANY;
  const { data, error } = await supabase.auth.signUp({
    email: email.data,
    password: password.data,
    options: { emailRedirectTo: callbackUrl(), data: { terms_version: TERMS_VERSION, terms_accepted_at: new Date().toISOString() } },
  });
  if (error && error.code !== "user_already_exists") {
    if (error.code === "weak_password") return { message: "That password is too easy to guess. Try a longer one." };
    if (error.status === 429) return TOO_MANY;
    console.error("Sign-up failed", error.code, error.message);
    return { message: "Your account wasn't created. Try again." };
  }
  if (data.session) redirect("/onboarding"); // only when email confirmation is switched off in Supabase
  return { ok: true, message: "Check your email to confirm your account. If you already have one, log in instead." };
}

export async function sendSignInLink(_: FormState | null, form: FormData): Promise<FormState> {
  const email = emailSchema.safeParse(form.get("email"));
  if (!email.success) return BAD_EMAIL;
  const supabase = await supabaseServer();
  if (!supabase) return NOT_SET_UP;
  if (!allow(`link:${email.data}`, TRIES_PER_MINUTE)) return TOO_MANY;
  // No new accounts here: signing up is where people see the terms.
  const { error } = await supabase.auth.signInWithOtp({ email: email.data, options: { emailRedirectTo: callbackUrl(), shouldCreateUser: false } });
  if (error && error.code !== "otp_disabled" && error.code !== "user_not_found") {
    console.error("Sign-in link failed", error.code, error.message);
    return { message: "The link couldn't be sent. Wait a minute and try again." };
  }
  return { ok: true, message: "If that email has an account, a login link is on its way." };
}

export async function requestPasswordReset(_: FormState | null, form: FormData): Promise<FormState> {
  const email = emailSchema.safeParse(form.get("email"));
  if (!email.success) return BAD_EMAIL;
  const supabase = await supabaseServer();
  if (!supabase) return NOT_SET_UP;
  if (!allow(`reset:${email.data}`, TRIES_PER_MINUTE)) return TOO_MANY;
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: callbackUrl("reset") });
  if (error) {
    console.error("Password reset failed", error.code, error.message);
    return { message: "The email couldn't be sent. Wait a minute and try again." };
  }
  return { ok: true, message: "If that email has an account, a reset link is on its way. Open it in this browser." };
}

/** Used after a reset link, and from settings, where the current password is also sent. */
export async function changePassword(_: FormState | null, form: FormData): Promise<FormState> {
  const account = await getAccount();
  if (!account) redirect("/login");
  const password = passwordSchema.safeParse(form.get("password"));
  if (!password.success) return { message: password.error.issues[0].message };
  const supabase = await supabaseServer();
  if (!supabase) return NOT_SET_UP;
  if (!allow(`password:${account.id}`, TRIES_PER_MINUTE)) return TOO_MANY;
  const current = form.get("current");
  const { error } = await supabase.auth.updateUser({
    password: password.data,
    ...(typeof current === "string" ? { current_password: current } : {}),
  });
  if (error) {
    if (error.code === "same_password") return { message: "That's already your password. Choose a new one." };
    if (error.code === "weak_password") return { message: "That password is too easy to guess. Try a longer one." };
    console.error("Password change failed", error.code, error.message);
    return { message: "Your password wasn't changed. Check your current password and try again." };
  }
  // Anyone else who was signed in with the old password is signed out.
  const others = await supabase.auth.signOut({ scope: "others" });
  if (others.error) console.error("Signing out other devices failed", others.error.message);
  return { ok: true, message: "Your password is changed. Other devices are signed out." };
}

async function endSession(scope: "local" | "global") {
  await (await supabaseServer())?.auth.signOut({ scope });
  (await cookies()).delete(KEEP_COOKIE);
}

export async function logOut(): Promise<void> {
  await endSession("local");
  redirect("/login");
}

export async function logOutEverywhere(): Promise<void> {
  await endSession("global");
  redirect("/login");
}

export async function deleteAccount(_: FormState | null, form: FormData): Promise<FormState> {
  const account = await getAccount();
  if (!account) redirect("/login");
  if (String(form.get("confirm")).trim().toUpperCase() !== "DELETE") return { message: "Type DELETE to confirm." };
  if (!(await supabaseServer())) return NOT_SET_UP;
  try {
    await deleteLogin(account.id);
    // The database already does this through its link to the login. Repeating it is harmless.
    await deleteLearner(await getDb(), account.id);
  } catch (error) {
    console.error("Account deletion failed", error);
    return { message: "Your account may not be fully deleted. Try again, or email us from the privacy page." };
  }
  await endSession("local");
  redirect("/login?deleted=1");
}
