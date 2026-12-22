"use client";

import Link from "next/link";
import { useActionState } from "react";
import { changePassword } from "@/app/auth-actions";
import { Button } from "@/components/ui/button";
import { FormMessage } from "./FormMessage";
import { PasswordField } from "./PasswordField";

/** After a reset link the old password is unknown, so only settings asks for it. */
export function PasswordForm({ askCurrent }: { askCurrent: boolean }) {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} className="max-w-md space-y-4">
      {askCurrent && <PasswordField label="Current password" name="current" />}
      <PasswordField label="New password" isNew />
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Change password"}</Button>
      <FormMessage state={state} />
      {state?.ok && !askCurrent && <Link href="/" className="underline">Continue to the app</Link>}
    </form>
  );
}
