"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { saveTileResult, type TileResult } from "@/app/actions";
import { SpeakLine } from "@/components/audio/SpeakButton";
import { Button } from "@/components/ui/button";
import { speak, type SpeakOutcome } from "@/lib/audio/client/speaker";
import type { TilePair } from "@/lib/content/tiles";

/** What every card and tile shares: thick enough to look solid, and it lifts a little under the pointer. */
export const TILE = "relative min-w-0 rounded-xl shadow-md leading-tight hyphens-auto wrap-anywhere motion-safe:transition-transform motion-safe:not-aria-disabled:hover:-translate-y-0.5";

/** A domino: glossy white raised ivory tile split cleanly down the middle by a dark bar. */
export const DOMINO = "ivory-piece grid min-h-16 grid-cols-[1fr_auto_1fr] items-stretch rounded-xl border border-white bg-gradient-to-b from-white via-[#fcfcfa] to-[#f1efe9] py-2 text-lg leading-tight text-[#1a1a1a] shadow-[0_5px_0_#d6d3cb,0_10px_18px_rgba(18,33,29,0.16)] wrap-anywhere";

/** Reads a line aloud, and remembers whether the device could. */
export function useSay() {
  const [outcome, setOutcome] = useState<SpeakOutcome | null>(null);
  const say = (text: string) => void speak(text, "normal").then(setOutcome);
  return { say, outcome };
}

/** What to say for the Portuguese tile alone. A few words are spoken differently from how they're printed. */
export const leftSpeech = (pair: TilePair) => (pair.right === pair.en ? pair.spoken : pair.left);

/** What a pair says in full: “casa de banho”, or “puxar” on its own when the other half is English. */
export function PairLine({ pair, children }: { pair: TilePair; children?: ReactNode }) {
  return (
    <SpeakLine text={pair.spoken} slow>
      <p><strong lang="pt-PT">{pair.right === pair.en ? pair.left : pair.spoken}</strong>, {pair.en}</p>
      {children}
    </SpeakLine>
  );
}

const NOT_SAVED: Record<TileResult["game"], string> = {
  pairs: "The words you missed weren't saved for review.",
  bank: "This game wasn't saved, so the same words may come up again.",
  dominoes: "This pattern wasn't added to your list to work on.",
};

/** The end of a game. Saves once, when there is something to save. */
export function Result({ title, miss, onAgain, children, extra }: { title: string; miss: TileResult | null; onAgain: () => void; children?: ReactNode; extra?: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  async function save() {
    setFailed(false);
    try {
      if (miss) await saveTileResult(miss);
    } catch {
      setFailed(true);
    }
  }
  useEffect(() => {
    if (started.current) return; // React runs effects twice in development; save once
    started.current = true;
    heading.current?.focus();
    void save();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="space-y-5 border-l-4 border-sun bg-card p-5">
      <h2 ref={heading} tabIndex={-1} className="outline-none">{title}</h2>
      {children}
      {failed && <p role="alert" className="flex flex-wrap items-center gap-3 text-brick">{miss && NOT_SAVED[miss.game]}<Button variant="outline" onClick={() => void save()}>Save again</Button></p>}
      <div className="flex flex-wrap gap-3"><Button size="lg" onClick={onAgain}>Play again</Button>{extra}</div>
    </section>
  );
}

/** Missed pairs with audio, and a round of just those. */
export function MissedPairs({ pairs }: { pairs: readonly TilePair[] }) {
  if (pairs.length === 0) return null;
  return (
    <div className="space-y-3">
      <h3>Worth another look</h3>
      <ul className="space-y-3">{pairs.map((pair) => <li key={pair.id}><PairLine pair={pair}>{pair.clue && <p className="max-w-prose text-muted-foreground">{pair.clue}</p>}</PairLine></li>)}</ul>
    </div>
  );
}
