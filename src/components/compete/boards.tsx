"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Mark, PlayView } from "@/lib/compete/types";
import { cn } from "@/lib/utils";

const RIDES = [
  { steps: 1, label: "1 stop", what: "Say what a phrase means" },
  { steps: 2, label: "2 stops", what: "Listen, or pick the Portuguese" },
  { steps: 3, label: "3 stops", what: "Type it, or build the sentence" },
] as const;

export function BoardGame({ board, busy, onStep }: { board: NonNullable<PlayView["board"]>; busy: boolean; onStep: (steps: 1 | 2 | 3) => void }) {
  return (
    <div className="space-y-5">
      <div role="img" aria-label={`The tram is at stop ${board.position} of ${board.length}`} className="flex items-center gap-0.5 bg-kiosk px-3 py-4 sm:gap-1">
        {Array.from({ length: board.length + 1 }, (_, stop) => (
          <span key={stop} className={cn("h-3 flex-1 rounded-full", stop === board.position ? "h-7 bg-sun" : stop < board.position ? "bg-white" : "bg-kiosk-line")} />
        ))}
      </div>
      {board.choosing && (
        <div className="grid gap-3 sm:grid-cols-3">
          {RIDES.map((ride) => (
            <button key={ride.steps} type="button" disabled={busy} onClick={() => onStep(ride.steps)} className="border-2 border-input bg-card px-4 py-3 text-left hover:border-kiosk disabled:opacity-60">
              <span className="block font-board text-2xl font-semibold">{ride.label}</span>{ride.what}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function PairsGame({ cards, missed, onFlip }: { cards: NonNullable<PlayView["cards"]>; missed: number[]; onFlip: (card: number) => void }) {
  return (
    <div className="space-y-3">
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3">
        {cards.map((card, i) => (
          <li key={i}>
            <button type="button" aria-disabled={card.matched || undefined} onClick={() => { if (!card.matched) onFlip(i); }} aria-label={card.text === null ? `Card ${i + 1}, face down` : undefined}
              className={cn("flex h-24 w-full items-center justify-center p-1 text-center text-sm leading-tight break-words sm:text-base",
                card.text === null ? "bg-kiosk text-white hover:bg-kiosk-deep" : card.matched ? "border-2 border-kiosk bg-secondary" : missed.includes(i) ? "border-2 border-brick bg-card" : "border-2 border-sun bg-card")}>
              {card.text === null ? <span aria-hidden className="font-board text-3xl">{i + 1}</span> : <span lang={card.lang} className="max-w-full">{card.text}</span>}
            </button>
          </li>
        ))}
      </ul>
      <p aria-live="polite">{missed.length ? "Not a pair. Remember where they are, then turn over another card." : "Find the Portuguese and its English."}</p>
    </div>
  );
}

const MARKS: Record<Mark, { style: string; label: string }> = {
  hit: { style: "bg-kiosk text-white", label: "right place" },
  near: { style: "bg-sun text-foreground underline underline-offset-4", label: "in the word, wrong place" },
  miss: { style: "bg-muted text-muted-foreground", label: "not in the word" },
};

export function WordGame({ word, busy, onGuess }: { word: NonNullable<PlayView["word"]>; busy: boolean; onGuess: (word: string) => void }) {
  const [text, setText] = useState("");
  return (
    <div className="max-w-md space-y-4">
      <p>{word.length} letters. Topic: {word.clue.toLowerCase()}. Leave accents out.</p>
      <ol className="space-y-1.5">
        {word.guesses.map((guess, row) => (
          <li key={row} className="flex gap-1.5">
            {[...guess.letters].map((letter, i) => (
              <span key={i} className={cn("flex size-10 items-center justify-center font-board text-2xl font-semibold uppercase", MARKS[guess.marks[i]].style)}>
                {letter}<span className="sr-only"> {MARKS[guess.marks[i]].label}, </span>
              </span>
            ))}
          </li>
        ))}
      </ol>
      {word.guesses.length > 0 && <p className="text-sm">Green: right place. Yellow and underlined: in the word, wrong place. Gray: not in the word.</p>}
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onGuess(text); }}>
        <Label htmlFor="guess" className="text-base">Guess {word.guesses.length + 1} of {word.tries}</Label>
        <Input id="guess" lang="pt-PT" autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={word.length} value={text} onChange={(e) => setText(e.target.value)} className="h-11 bg-card text-base md:text-base" />
        <Button size="lg" type="submit" disabled={busy || text.trim().length !== word.length}>Guess</Button>
      </form>
    </div>
  );
}

export function HangmanGame({ hangman, onLetter }: { hangman: NonNullable<PlayView["hangman"]>; onLetter: (letter: string) => void }) {
  return (
    <div className="space-y-4">
      <p>In English: <strong>{hangman.clue}</strong>. {hangman.missesLeft} {hangman.missesLeft === 1 ? "miss" : "misses"} left.</p>
      <p className="font-board text-4xl tracking-[0.2em] break-words" aria-label={[...hangman.pattern].map((c) => (c === "_" ? "blank" : c === " " ? "space" : c)).join(", ")}>{hangman.pattern}</p>
      <div role="group" aria-label="Letters" className="grid max-w-xl grid-cols-7 gap-1.5 sm:grid-cols-9">
        {[..."abcdefghijklmnopqrstuvwxyz"].map((letter) => {
          const used = hangman.used.includes(letter);
          // aria-disabled, not disabled: a disabled button drops keyboard focus.
          return <button key={letter} type="button" aria-disabled={used || undefined} onClick={() => { if (!used) onLetter(letter); }} className="h-11 border-2 border-input bg-card font-board text-xl uppercase hover:border-kiosk aria-disabled:opacity-40">{letter}</button>;
        })}
      </div>
      <p className="text-sm">One key covers a letter with or without its accent: A also finds Á, Â and Ã.</p>
    </div>
  );
}
