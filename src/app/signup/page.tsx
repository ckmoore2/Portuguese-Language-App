import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LocalModeNotice } from "@/components/site/LocalModeNotice";
import { getUserId } from "@/lib/auth";
import { isLocalMode } from "@/lib/config";
import { SignupForm } from "./SignupForm";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignupPage() {
  const local = isLocalMode();
  if (!local && (await getUserId())) redirect("/");
  return (
    <section className="mx-auto max-w-md space-y-6">
      <h1>Create your account</h1>
      {local && <LocalModeNotice />}
      <SignupForm />
      <p className="border-t pt-6">Already have an account? <Link href="/login" className="underline">Log in</Link></p>
    </section>
  );
}
