"use client";

import Link from "next/link";
import { useActionState } from "react";
import { logIn, sendSignInLink } from "@/app/auth-actions";
import { EmailField } from "@/components/site/EmailField";
import { FormMessage } from "@/components/site/FormMessage";
import { PasswordField } from "@/components/site/PasswordField";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const [state, action, pending] = useActionState(logIn, null);
  const [linkState, linkAction, linkPending] = useActionState(sendSignInLink, null);
  return (
    <div className="space-y-8">
      <form action={action} className="space-y-4">
        <EmailField />
        <PasswordField label="Password" />
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name="keep" className="size-5 accent-kiosk" />Keep me logged in on this device for 90 days
        </label>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Button type="submit" size="lg" disabled={pending}>{pending ? "Logging in…" : "Log in"}</Button>
          <Link href="/forgot-password" className="underline">Forgot your password?</Link>
        </div>
        <FormMessage state={state} />
      </form>
      <details>
        <summary className="cursor-pointer underline">Log in with an email link instead</summary>
        <form action={linkAction} className="mt-4 space-y-4">
          <EmailField id="link-email" />
          <Button type="submit" variant="outline" size="lg" disabled={linkPending}>{linkPending ? "Sending…" : "Email me a link"}</Button>
          <FormMessage state={linkState} />
        </form>
      </details>
    </div>
  );
}
