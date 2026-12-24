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

export function WordMatchGame({ wordPairs, busy, onPair }: { wordPairs: NonNullable<PlayView["wordPairs"]>; busy: boolean; onPair: (left: number, right: number) => void }) {
  const [leftPick, setSelectedLeft] = useState<number | null>(null);
  const [rightPick, setSelectedRight] = useState<number | null>(null);
  // A tile can be picked while the last pair is being checked, so it may turn out to be matched
  const selectedLeft = leftPick !== null && !wordPairs.left[leftPick].matched ? leftPick : null;
  const selectedRight = rightPick !== null && !wordPairs.right[rightPick].matched ? rightPick : null;

  function pickLeft(index: number) {
    if (wordPairs.left[index].matched) return;
    if (selectedRight !== null) {
      if (busy) return;
      const right = selectedRight;
      setSelectedLeft(null);
      setSelectedRight(null);
      onPair(index, right);
      return;
    }
    setSelectedLeft(selectedLeft === index ? null : index);
  }

  function pickRight(index: number) {
    if (wordPairs.right[index].matched) return;
    if (selectedLeft !== null) {
      if (busy) return;
      const left = selectedLeft;
      setSelectedLeft(null);
      setSelectedRight(null);
      onPair(left, index);
      return;
    }
    setSelectedRight(selectedRight === index ? null : index);
  }

  const tileStyle = (matched: boolean, selected: boolean, missed: boolean) =>
    cn(
      "min-h-14 w-full border-2 px-3 py-2 text-left text-sm leading-tight break-words sm:text-base",
      matched ? "border-kiosk bg-secondary opacity-70" : selected ? "border-sun bg-sun/20 font-semibold" : missed ? "border-brick bg-card" : "border-input bg-card hover:border-kiosk",
    );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:gap-5">
        <div role="group" aria-label="Portuguese phrases" className="space-y-2">
          <p className="text-sm font-semibold text-muted-foreground">Portuguese</p>
          <ul className="space-y-2">
            {wordPairs.left.map((item, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={selectedLeft === i}
                  aria-disabled={item.matched || undefined}
                  onClick={() => pickLeft(i)}
                  className={tileStyle(item.matched, selectedLeft === i, wordPairs.missed?.[0] === i)}
                >
                  <span lang="pt-PT">{item.text}</span>
                  {item.matched && <span className="sr-only"> (matched)</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div role="group" aria-label="English meanings" className="space-y-2">
          <p className="text-sm font-semibold text-muted-foreground">English</p>
          <ul className="space-y-2">
            {wordPairs.right.map((item, i) => (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={selectedRight === i}
                  aria-disabled={item.matched || undefined}
                  onClick={() => pickRight(i)}
                  className={tileStyle(item.matched, selectedRight === i, wordPairs.missed?.[1] === i)}
                >
                  <span>{item.text}</span>
                  {item.matched && <span className="sr-only"> (matched)</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {selectedLeft !== null ? `Selected “${wordPairs.left[selectedLeft].text}” — now pick its English match.`
          : selectedRight !== null ? `Selected “${wordPairs.right[selectedRight].text}” — now pick its Portuguese match.`
          : "Pick one tile from each column to match the pair."}
      </p>
    </div>
  );
}

export function DominoesGame({ dominoes, busy, onPlace }: { dominoes: NonNullable<PlayView["dominoes"]>; busy: boolean; onPlace: (tile: number) => void }) {
  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-lg bg-kiosk p-4 text-white">
        <p className="text-sm font-semibold text-sun">Grammar chain</p>
        <ol className="flex flex-wrap items-center gap-2" aria-label="Placed domino chain">
          <li className="inline-flex overflow-hidden rounded border-2 border-white/40 bg-kiosk-deep text-sm">
            <span className="px-2.5 py-2 text-white/75">Start</span>
            <span className="border-l-2 border-white/40 bg-white px-2.5 py-2 font-semibold text-kiosk-deep">{dominoes.startPrompt}</span>
          </li>
          {dominoes.chain.map((tile, i) => (
            <li key={i} className="inline-flex overflow-hidden rounded border-2 border-white/40 bg-card text-sm text-foreground">
              <span lang="pt-PT" className="px-2.5 py-2 font-semibold">{tile.left}</span>
              <span className="border-l-2 border-input bg-secondary px-2.5 py-2">{tile.right}</span>
            </li>
          ))}
          {dominoes.openPrompt !== null && (
            <li className="inline-flex items-center rounded border-2 border-dashed border-sun bg-sun/15 px-3 py-2 text-sm font-semibold text-sun">
              Match: {dominoes.openPrompt}
            </li>
          )}
        </ol>
      </div>

      <div className="space-y-2">
        <p className="font-semibold">Your domino tiles</p>
        <ul role="group" aria-label="Domino tiles" className="grid gap-3 sm:grid-cols-2">
          {dominoes.hand.map((tile, i) => {
            const isMissed = dominoes.missed === i;
            return (
              <li key={i}>
                <button
                  type="button"
                  aria-disabled={tile.placed || undefined}
                  onClick={() => { if (!busy && !tile.placed) onPlace(i); }}
                  className={cn(
                    "grid w-full grid-cols-2 overflow-hidden rounded border-2 text-left text-sm transition-colors sm:text-base",
                    tile.placed ? "border-kiosk bg-secondary opacity-50" : isMissed ? "border-brick bg-card" : "border-input bg-card hover:border-kiosk",
                  )}
                >
                  <span lang="pt-PT" className="px-3 py-3 font-semibold break-words">{tile.left}</span>
                  <span className="sr-only">, opens </span>
                  <span className="border-l-2 border-input bg-muted/40 px-3 py-3 text-muted-foreground break-words">{tile.right}</span>
                  {tile.placed && <span className="sr-only">, placed</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {dominoes.openPrompt !== null
          ? `Pick the tile whose left side fits “${dominoes.openPrompt}”.`
          : "All six grammar tiles connected."}
      </p>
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
