import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PasswordForm } from "@/components/site/PasswordForm";
import { getUserId } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose a new password" };

/** The reset link signs the person in first, through /auth/callback. */
export default async function ResetPasswordPage() {
  if (!(await getUserId())) redirect("/login?error=link");
  return (
    <section className="mx-auto max-w-md space-y-6">
      <h1>Choose a new password</h1>
      <PasswordForm askCurrent={false} />
    </section>
  );
}
