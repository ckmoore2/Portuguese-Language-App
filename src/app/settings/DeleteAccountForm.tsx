"use client";

import { useActionState } from "react";
import { deleteAccount } from "@/app/auth-actions";
import { FormMessage } from "@/components/site/FormMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState(deleteAccount, null);
  return (
    <form action={action} className="mt-3 max-w-md space-y-3">
      <p>This deletes your login, goals, notes, results and reviews. It can&apos;t be undone. Download your data first if you want a copy.</p>
      <Label htmlFor="confirm" className="text-base">Type DELETE to confirm</Label>
      <Input id="confirm" name="confirm" autoComplete="off" required className="h-11 bg-card text-base md:text-base" />
      <Button type="submit" variant="destructive" disabled={pending}>{pending ? "Deleting…" : "Delete my account"}</Button>
      <FormMessage state={state} />
    </form>
  );
}
