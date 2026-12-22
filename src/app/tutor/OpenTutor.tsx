"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TutorChat } from "@/components/TutorChat";
import { Button } from "@/components/ui/button";
import type { Region } from "@/lib/domain";

const MODES = [
  { id: "open", label: "Talk with the tutor", done: "End and save notes" },
  { id: "assistant", label: "Ask about the app", done: "Back to the tutor" },
  { id: "questions", label: "Play 20 Questions", done: "Back to the tutor" },
] as const;
type ModeId = (typeof MODES)[number]["id"];

export function OpenTutor({ region }: { region: Region }) {
  const router = useRouter();
  const [mode, setMode] = useState<ModeId>("open");
  /** Chats opened so far. They stay on the page, hidden, so switching doesn't lose a conversation. */
  const [opened, setOpened] = useState<ModeId[]>(["open"]);
  /** Each 20 Questions game is a new chat with its own word. */
  const [game, setGame] = useState(() => Math.floor(Math.random() * 900_000));
  function open(id: ModeId) {
    setMode(id);
    setOpened((ids) => (ids.includes(id) ? ids : [...ids, id]));
  }
  return (
    <div className="space-y-6">
      <div role="group" aria-label="What to do" className="flex flex-wrap gap-2">
        {MODES.map((entry) => <Button key={entry.id} variant={entry.id === mode ? "default" : "outline"} aria-pressed={entry.id === mode} onClick={() => open(entry.id)}>{entry.label}</Button>)}
      </div>
      {MODES.filter((entry) => opened.includes(entry.id)).map((entry) => (
        <div key={entry.id} hidden={entry.id !== mode} className="space-y-6">
          {entry.id === "questions" && <Button variant="outline" onClick={() => setGame(game + 1)}>New word</Button>}
          <TutorChat key={entry.id === "questions" ? game : 0} mode={entry.id} round={game} mission="cascading_cafe" region={region} doneLabel={entry.done} onDone={() => (entry.id === "open" ? router.push("/notes") : open("open"))} />
        </div>
      ))}
    </div>
  );
}
