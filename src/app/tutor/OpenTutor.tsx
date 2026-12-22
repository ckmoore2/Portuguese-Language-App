"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TutorChat } from "@/components/TutorChat";
import { Button } from "@/components/ui/button";
import type { Region } from "@/lib/domain";

const MODES = [
  { id: "open", label: "Talk with the tutor", done: "End and save notes", to: "/notes" },
  { id: "assistant", label: "Ask about the app", done: "Done", to: "/" },
  { id: "questions", label: "Play 20 Questions", done: "Stop playing", to: "/compete" },
] as const;

export function OpenTutor({ region }: { region: Region }) {
  const router = useRouter();
  const [mode, setMode] = useState<(typeof MODES)[number]>(MODES[0]);
  return (
    <div className="space-y-6">
      <div role="group" aria-label="What to do" className="flex flex-wrap gap-2">
        {MODES.map((entry) => <Button key={entry.id} variant={entry.id === mode.id ? "default" : "outline"} aria-pressed={entry.id === mode.id} onClick={() => setMode(entry)}>{entry.label}</Button>)}
      </div>
      <TutorChat key={mode.id} mode={mode.id} mission="cascading_cafe" region={region} doneLabel={mode.done} onDone={() => router.push(mode.to)} />
    </div>
  );
}
