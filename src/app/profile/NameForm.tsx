"use client";

import { useActionState } from "react";
import { saveDisplayName } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function NameForm({ name }: { name: string | null }) {
  const [state, action, pending] = useActionState(saveDisplayName, null);
  return (
    <form action={action} className="max-w-md space-y-2">
      <Label htmlFor="name" className="text-base">What should we call you?</Label>
      <p id="name-help">Optional. A first name or nickname is enough.</p>
      <div className="flex gap-2">
        <Input id="name" name="name" key={name} defaultValue={name ?? ""} maxLength={60} autoComplete="nickname" aria-describedby="name-help" className="h-11 bg-card text-base md:text-base" />
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </div>
      <p aria-live="polite" className="min-h-7">{state?.message}</p>
    </form>
  );
}
