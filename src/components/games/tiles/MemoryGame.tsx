"use client";

import { useState } from "react";
import { Volume2 } from "lucide-react";
import { VoiceNotice } from "@/components/audio/SpeakButton";
import { ItemArt } from "@/components/games/ItemArt";
import { Button } from "@/components/ui/button";
import { FRESH, type TileDeck, type TilePair } from "@/lib/content/tiles";
import { dealMemory, flipCard, NEW_MEMORY, type MemoryCard, type MemoryFace } from "@/lib/game/tiles";
import { cn } from "@/lib/utils";
import { leftSpeech, MissedPairs, PairLine, Result, TILE, useSay } from "./parts";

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
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((card, i) => {
          const matched = state.matched.includes(card.pair.id);
          const up = matched || state.up.includes(i);
          return (
            <li key={i}>
              {/* Matched cards stay focusable, so keyboard users don't lose their place. */}
              <button type="button" aria-disabled={matched || undefined} aria-label={up ? undefined : `Card ${i + 1}, face down`} onClick={() => flip(i)}
                className={cn(TILE, "flex min-h-28 w-full flex-col items-center justify-center gap-1 text-center",
                  !up && "border-tile bg-tile text-white hover:border-sun", matched && "border-kiosk bg-secondary hover:border-kiosk", up && !matched && (state.up.length === 2 ? "border-brick" : "border-sun"))}>
                {up ? <Face card={card} deck={deck} face={matched ? "words" : face} /> : <span aria-hidden className="font-board text-4xl">{i + 1}</span>}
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
  if (side === "right") {
    if (face === "pictures" && pair.icon) return <><span className="sr-only">Picture: {pair.en}</span><ItemArt icon={pair.icon} size={64} /></>;
    return <span lang={deck.rightLang}>{pair.right}</span>;
  }
  if (face === "sound") return <><Volume2 aria-hidden /><span>Listen</span></>;
  return <><strong lang="pt-PT">{pair.left}</strong>{deck.showEnglish && <span className="text-base text-muted-foreground">{pair.en}</span>}</>;
}
