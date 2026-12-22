"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setTutorNotes } from "@/app/actions";

export function NotesToggle({ on }: { on: boolean }) {
  const [shown, setShown] = useOptimistic(on);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();
  const change = (next: boolean) =>
    startTransition(async () => {
      setShown(next);
      setFailed(false);
      try { await setTutorNotes(next); } catch { setFailed(true); }
    });
  return (
    <div className="max-w-prose space-y-1">
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" className="size-5 shrink-0 accent-kiosk" checked={shown} onChange={(e) => change(e.target.checked)} />Let the tutor add notes about me after a conversation
      </label>
      <p>When this is off, new conversations aren&apos;t added to your notes. Notes you already have stay until you remove them.</p>
      {failed && <p role="alert" className="text-brick">That wasn&apos;t saved. Try again.</p>}
    </div>
  );
}
