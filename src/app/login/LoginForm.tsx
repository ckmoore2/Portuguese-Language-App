"use client";

import { useActionState } from "react";
import { sendSignInLink } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [state, action, pending] = useActionState(sendSignInLink, null);
  return (
    <form action={action} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required className="h-11 bg-card text-base" />
      </div>
      <Button type="submit" size="lg" disabled={pending}>{pending ? "Sending…" : "Email me a sign-in link"}</Button>
      <p aria-live="polite">{state?.message}</p>
    </form>
  );
}
