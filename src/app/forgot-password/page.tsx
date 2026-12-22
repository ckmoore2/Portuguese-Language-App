import type { Metadata } from "next";
import Link from "next/link";
import { ForgotForm } from "./ForgotForm";

export const metadata: Metadata = { title: "Reset your password" };

export default function ForgotPasswordPage() {
  return (
    <section className="mx-auto max-w-md space-y-6">
      <h1>Reset your password</h1>
      <p>Enter the email you signed up with. We&apos;ll send a link for choosing a new password.</p>
      <ForgotForm />
      <p><Link href="/login" className="underline">Back to log in</Link></p>
    </section>
  );
}
