"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "@/app/auth-actions";
import { EmailField } from "@/components/site/EmailField";
import { FormMessage } from "@/components/site/FormMessage";
import { Button } from "@/components/ui/button";

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, null);
  return (
    <form action={action} className="space-y-4">
      <EmailField />
      <Button type="submit" size="lg" disabled={pending}>{pending ? "Sending…" : "Email me a reset link"}</Button>
      <FormMessage state={state} />
    </form>
  );
}
