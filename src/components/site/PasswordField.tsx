"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MIN_PASSWORD } from "@/lib/content/legal";

/** `isNew` turns on the length rule and tells password managers to suggest one. */
export function PasswordField({ label, name = "password", isNew = false }: { label: string; name?: string; isNew?: boolean }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-base">{label}</Label>
      <div className="flex gap-2">
        <Input id={id} name={name} type={shown ? "text" : "password"} required minLength={isNew ? MIN_PASSWORD : undefined} maxLength={200}
          autoComplete={isNew ? "new-password" : "current-password"} aria-describedby={isNew ? `${id}-help` : undefined} className="h-11 bg-card text-base md:text-base" />
        <Button type="button" variant="outline" aria-pressed={shown} aria-label={`Show ${label.toLowerCase()}`} onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</Button>
      </div>
      {isNew && <p id={`${id}-help`}>At least {MIN_PASSWORD} characters. A few random words work well.</p>}
    </div>
  );
}
