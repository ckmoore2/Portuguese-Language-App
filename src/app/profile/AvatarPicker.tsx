"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { saveAvatar } from "@/app/actions";
import { AVATAR_OPTIONS, type AvatarId } from "@/lib/content/assets";
import { cn } from "@/lib/utils";

export function AvatarPicker({ avatar }: { avatar: string | null }) {
  const [selected, setSelected] = useState<string | null>(avatar);
  const saved = useRef(avatar);
  const wanted = useRef(avatar);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function pick(id: AvatarId) {
    wanted.current = id;
    setSelected(id);
    setMessage("");
    startTransition(async () => {
      try {
        const result = await saveAvatar(id);
        saved.current = id;
        setMessage(result.message);
      } catch {
        if (wanted.current === id) setSelected(saved.current); // a newer choice is still on its way
        setMessage("Couldn't save your avatar. Try again.");
      }
    });
  }

  return (
    <fieldset className="space-y-3">
      <legend className="font-heading text-2xl font-semibold">Avatar</legend>
      <div className="flex flex-wrap gap-3">
        {AVATAR_OPTIONS.map((option) => {
          const active = selected === option.id;
          return (
            <label
              key={option.id}
              className={cn(
                "cursor-pointer rounded-full border-4 p-0.5 transition-colors has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-tile",
                active ? "border-kiosk bg-sun" : "border-transparent hover:border-tile",
              )}
            >
              <input
                type="radio"
                name="avatar"
                value={option.id}
                checked={active}
                onChange={() => pick(option.id)}
                className="sr-only"
                aria-label={option.label}
              />
              <Image
                src={option.src}
                alt=""
                width={72}
                height={72}
                className="size-18 rounded-full object-cover"
              />
            </label>
          );
        })}
      </div>
      <p aria-live="polite" className="min-h-6 text-sm text-muted-foreground">{pending ? "Saving…" : message}</p>
    </fieldset>
  );
}
