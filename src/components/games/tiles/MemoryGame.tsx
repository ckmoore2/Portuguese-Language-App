"use client";

import { useState } from "react";
import { Check, Diamond, Spade, Volume2 } from "lucide-react";
import { VoiceNotice } from "@/components/audio/SpeakButton";
import { Button } from "@/components/ui/button";
import { FRESH, type TileDeck, type TilePair } from "@/lib/content/tiles";
import { dealMemory, flipCard, NEW_MEMORY, type MemoryCard, type MemoryFace } from "@/lib/game/tiles";
import { cn } from "@/lib/utils";
import { leftSpeech, MissedPairs, PairLine, Result, TILE, useSay } from "./parts";
import { TilePicture } from "./TilePicture";

/** The back of every card: a plain tile pattern in blue. */
const BACK = "border-2 border-ivory bg-spade bg-[repeating-linear-gradient(45deg,transparent_0_9px,rgb(255_255_255/.16)_9px_11px),repeating-linear-gradient(-45deg,transparent_0_9px,rgb(255_255_255/.16)_9px_11px)] ring-2 ring-spade focus-visible:outline-offset-4";

interface Props {
  deck: TileDeck;
  count: number;
  face: MemoryFace;
  seed: number;
  due: readonly string[];
  onAgain: () => void;
  onPractice: (pairs: TilePair[]) => void;
}

export function MemoryGame({ deck, count, face, seed, due, onAgain, onPractice }: Props) {
  const [cards] = useState(() => dealMemory(deck.pairs, count, seed, due));
  const [state, setState] = useState(NEW_MEMORY);
  const { say, outcome } = useSay();
  const pairs = [...new Set(cards.map((card) => card.pair))];
  const done = state.matched.length === pairs.length;
  const missed = pairs.filter((pair) => state.missed.includes(pair.id));
  const last = pairs.find((pair) => pair.id === state.matched.at(-1));

  function flip(index: number) {
    const next = flipCard(state, cards, index);
    const { pair, side } = cards[index];
    if (next === state) {
      // Pressing the open Portuguese card again repeats it, at no cost
      if (side === "left" && state.up.includes(index)) say(leftSpeech(pair));
      return;
    }
    setState(next);
    if (next.matched.length > state.matched.length) say(pair.spoken);
    else if (side === "left") say(leftSpeech(pair));
    else if (deck.rightLang === "pt-PT") say(pair.right);
  }

  if (done) {
    return (
      <Result title="All matched" miss={deck.group === FRESH ? { game: "bank", results: pairs.map((pair) => ({ id: pair.id, recall: "seen" })) } : null} onAgain={onAgain} extra={missed.length > 0 && (
        <Button size="lg" variant="outline" onClick={() => onPractice([...missed, ...pairs.filter((pair) => !missed.includes(pair))].slice(0, Math.max(3, missed.length)))}>Practice these as word pairs</Button>
      )}>
        <p>{state.turns} turns for {pairs.length} pairs.</p>
        <MissedPairs pairs={missed} />
      </Result>
    );
  }
  return (
    <section className="space-y-5" aria-label="Memory">
      <p>{state.matched.length} of {pairs.length} matched. {state.turns} {state.turns === 1 ? "turn" : "turns"}.</p>
      <ul className={cn("grid gap-3", deck.showEnglish ? "grid-cols-2 md:grid-cols-4" : "grid-cols-3 sm:grid-cols-4 lg:grid-cols-6")}>
        {cards.map((card, i) => {
          const matched = state.matched.includes(card.pair.id);
          const up = matched || state.up.includes(i);
          const portuguese = card.side === "left" || deck.rightLang === "pt-PT";
          const Suit = portuguese ? Spade : Diamond;
          return (
            <li key={i} className="flex">
              {/* Matched cards stay focusable, so keyboard users don't lose their place. */}
              <button type="button" aria-disabled={matched || undefined} aria-label={up ? undefined : `Card ${i + 1}, face down`} onClick={() => flip(i)}
                className={cn(TILE, "flex aspect-[3/4] w-full flex-col items-center justify-center text-center", !up && BACK,
                  up && "border-2 bg-ivory px-2.5 py-7 sm:px-3.5 sm:text-lg",
                  up && (portuguese ? "border-spade text-spade shadow-[0_5px_0_#0e2e66,0_8px_16px_rgba(22,66,138,0.16)]" : "border-diamond text-diamond shadow-[0_5px_0_#6e1218,0_8px_16px_rgba(158,27,36,0.14)]"),
                  up && !matched && (state.up.length === 2 ? "border-dashed border-brick ring-4 ring-brick focus-visible:outline-offset-4" : "ring-4 ring-sun focus-visible:outline-offset-4"), matched && "bg-secondary shadow-none")}>
                {up ? (
                  <>
                    <span aria-hidden className={cn("pointer-events-none absolute inset-1.5 rounded-lg border", portuguese ? "border-spade/45" : "border-diamond/40")} />
                    <Suit aria-hidden size={18} fill="currentColor" className="absolute top-2.5 left-2.5" />
                    <Face card={card} deck={deck} face={matched && face === "sound" ? "words" : face} />
                    <Suit aria-hidden size={18} fill="currentColor" className="absolute right-2.5 bottom-2.5 rotate-180" />
                    {matched && <Check aria-hidden size={22} className="absolute top-1.5 right-1.5 rounded-full bg-kiosk p-1 text-white" strokeWidth={3} />}
                  </>
                ) : <span aria-hidden className="grid size-12 place-items-center rounded-full bg-ivory font-board text-3xl text-spade">{i + 1}</span>}
                {matched && <span className="sr-only">, matched</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite" className="min-h-14">
        {state.up.length === 2 ? <p className="font-semibold">Those two don&apos;t match. Turn over another card when you&apos;re ready.</p> : last && state.up.length === 0 && <PairLine pair={last} />}
      </div>
      <VoiceNotice outcome={outcome} />
    </section>
  );
}

function Face({ card: { pair, side }, deck, face }: { card: MemoryCard; deck: TileDeck; face: MemoryFace }) {
  if (side === "left" && face === "sound") return <span className="flex flex-col items-center gap-1"><Volume2 aria-hidden /><span>Listen</span></span>;
  return (
    <span className="flex w-full flex-col items-center gap-2">
      {/* Both cards of a pair show the same picture */}
      {face === "pictures" && pair.icon && <TilePicture name={pair.icon} size={pair.icon.startsWith("art_") ? 84 : 60} />}
      <strong lang={side === "left" ? "pt-PT" : deck.rightLang} className={pair.icon?.startsWith("art_") ? "font-serif text-lg font-bold tracking-tight" : undefined}>{pair[side]}</strong>
      {side === "left" && deck.showEnglish && <span className="text-base text-muted-foreground">{pair.en}</span>}
    </span>
  );
}
