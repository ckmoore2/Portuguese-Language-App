"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUp } from "@/app/auth-actions";
import { EmailField } from "@/components/site/EmailField";
import { FormMessage } from "@/components/site/FormMessage";
import { PasswordField } from "@/components/site/PasswordField";
import { Button } from "@/components/ui/button";

export function SignupForm() {
  const [state, action, pending] = useActionState(signUp, null);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="space-y-4">
      <EmailField />
      <PasswordField label="Password" isNew />
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="adult" required className="size-5 shrink-0 accent-kiosk" />I&apos;m 18 or older
      </label>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="terms" required className="size-5 shrink-0 accent-kiosk" />
        <span>I agree to the <Link href="/terms" target="_blank" className="underline">terms</Link></span>
      </label>
      <p>The <Link href="/privacy" target="_blank" className="underline">privacy notice</Link> explains what the app stores and who else handles it.</p>
      <Button type="submit" size="lg" disabled={pending}>{pending ? "Creating…" : "Create account"}</Button>
      <FormMessage state={state} />
    </form>
  );
}
