"use client";

import { useState } from "react";
import { SpeakButton } from "@/components/audio/SpeakButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { QuestionView } from "@/lib/compete/types";

const ASK: Record<QuestionView["kind"], string> = {
  meaning: "What does this mean?", portuguese: "How do you say this?", listen: "Listen. What did you hear?", type: "Type this in Portuguese.",
  unscramble: "Put the words in order.", fact: "Life in Portugal",
};

interface Props {
  question: QuestionView;
  busy: boolean;
  onAnswer: (value: string) => void;
}

export function QuestionCard({ question, busy, onAnswer }: Props) {
  const { kind, prompt, options, tiles } = question;
  return (
    <div className="space-y-4">
      <p>{ASK[kind]}</p>
      {kind === "listen" ? <SpeakButton text={prompt} label="Hear it again" /> : <p lang={kind === "meaning" ? "pt-PT" : undefined} className="font-board text-3xl">{prompt}</p>}
      {options.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {options.map((option) => (
            <button key={option.id} type="button" disabled={busy} onClick={() => onAnswer(option.id)}
              className="min-h-14 border-2 border-input bg-card px-4 py-3 text-left hover:border-kiosk disabled:opacity-60">
              <span lang={kind === "portuguese" ? "pt-PT" : undefined}>{option.label}</span>
            </button>
          ))}
        </div>
      )}
      {kind === "type" && <TypeAnswer busy={busy} onAnswer={onAnswer} />}
      {kind === "unscramble" && <Tiles tiles={tiles} busy={busy} onAnswer={onAnswer} />}
    </div>
  );
}

function TypeAnswer({ busy, onAnswer }: Pick<Props, "busy" | "onAnswer">) {
  const [text, setText] = useState("");
  return (
    <form className="max-w-md space-y-3" onSubmit={(e) => { e.preventDefault(); onAnswer(text); }}>
      <Label htmlFor="answer" className="text-base">In Portuguese (accents are optional)</Label>
      <Input id="answer" lang="pt-PT" autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={200} value={text} onChange={(e) => setText(e.target.value)} className="h-11 bg-card text-base md:text-base" />
      <Button size="lg" type="submit" disabled={busy}>{text.trim() ? "Check" : "Skip"}</Button>
    </form>
  );
}

function Tiles({ tiles, busy, onAnswer }: Pick<Props, "busy" | "onAnswer"> & { tiles: string[] }) {
  const [picked, setPicked] = useState<number[]>([]);
  const tile = "min-h-11 border-2 border-input bg-card px-3 py-1.5 text-lg hover:border-kiosk disabled:opacity-60";
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Your sentence" className="flex min-h-14 flex-wrap gap-2 border-b-2 border-kiosk pb-2">
        {picked.map((i) => <button key={i} type="button" lang="pt-PT" className={tile} aria-label={`Remove ${tiles[i]}`} disabled={busy} onClick={() => setPicked(picked.filter((p) => p !== i))}>{tiles[i]}</button>)}
      </div>
      <div role="group" aria-label="Words to use" className="flex flex-wrap gap-2">
        {tiles.map((word, i) => picked.includes(i) ? null : <button key={i} type="button" lang="pt-PT" className={tile} disabled={busy} onClick={() => setPicked([...picked, i])}>{word}</button>)}
      </div>
      <Button size="lg" disabled={busy} onClick={() => onAnswer(picked.map((i) => tiles[i]).join(" "))}>{picked.length === tiles.length ? "Check" : "Skip"}</Button>
    </div>
  );
}
