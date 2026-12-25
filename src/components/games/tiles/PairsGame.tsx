"use client";

import { useEffect, useRef, useState } from "react";
import type { TileResult } from "@/app/actions";
import { VoiceNotice } from "@/components/audio/SpeakButton";
import { percent } from "@/components/SkillScores";
import { Button } from "@/components/ui/button";
import { FRESH, type TileDeck } from "@/lib/content/tiles";
import { accuracy } from "@/lib/game/engine";
import { buildPairRounds, forgotten, NEW_PAIRS, pairScores, pickTile } from "@/lib/game/tiles";
import { cn } from "@/lib/utils";
import { leftSpeech, MissedPairs, PairLine, Result, TILE, useSay } from "./parts";
import { TilePicture } from "./TilePicture";

export const SPRINT_SECONDS = 60;

interface Props {
  deck: TileDeck;
  seed: number;
  due: readonly string[];
  sprint: boolean;
  onAgain: () => void;
}

export function PairsGame({ deck, seed, due, sprint, onAgain }: Props) {
  const [lap, setLap] = useState(0);
  const [rounds, setRounds] = useState(() => buildPairRounds(deck.pairs, seed, due, deck.extras));
  const [round, setRound] = useState(0);
  const [state, setState] = useState(NEW_PAIRS);
  const [joined, setJoined] = useState(0);
  const [timeUp, setTimeUp] = useState(false);
  const next = useRef<HTMLButtonElement>(null);
  const { say, outcome } = useSay();

  const { left, right } = rounds[round];
  const cleared = left.every((pair) => state.matched.includes(pair.id));
  const find = (id: string) => deck.pairs.find((pair) => pair.id === id)!;
  const missed = deck.pairs.filter((pair) => state.misses[pair.id]);

  useEffect(() => {
    if (cleared) next.current?.focus();
  }, [cleared]);
  // The tiles that were on screen are gone, so put the keyboard back at the top of the new ones.
  const top = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (round + lap > 0) top.current?.focus({ preventScroll: true });
  }, [round, lap]);

  function choose(side: "left" | "right", id: string) {
    const after = pickTile(state, side, id);
    if (after === state) return;
    const fits = after.last?.fits;
    if (fits) {
      say(find(id).spoken);
      setJoined(joined + 1);
      // A sprint goes straight on, and round again when the deck runs out.
      if (sprint && left.every((pair) => after.matched.includes(pair.id))) {
        if (round + 1 < rounds.length) setRound(round + 1);
        else {
          setRounds(buildPairRounds(deck.pairs, seed + lap + 1, [], deck.extras));
          setLap(lap + 1);
          setRound(0);
          return setState({ ...NEW_PAIRS, misses: after.misses });
        }
      }
    } else if (side === "left" && !after.last && after.picked) say(leftSpeech(find(id)));
    setState(after);
  }

  if (sprint ? timeUp : round === rounds.length - 1 && cleared) {
    const again = sprint ? [] : forgotten(state.misses);
    // Only mission and bank words have a review schedule; the server checks each id.
    const miss: TileResult | null = deck.group === FRESH && !sprint
      ? { game: "bank", results: deck.pairs.map((pair) => ({ id: pair.id, recall: !state.misses[pair.id] })) }
      : deck.group === "Mission words" && again.length > 0 ? { game: "pairs", itemIds: again } : null;
    return (
      <Result title={sprint ? "Time's up" : "All joined"} miss={miss} onAgain={onAgain}>
        <p>{sprint ? `${joined} ${joined === 1 ? "pair" : "pairs"} in ${SPRINT_SECONDS} seconds.` : `You got ${percent(accuracy(pairScores(state)) ?? 0)}.`}</p>
        <MissedPairs pairs={missed} />
      </Result>
    );
  }

  const { last, picked } = state;
  const spare = right.length - left.length;
  const partner = deck.rightLang === "en" ? "English" : "The other half";
  const column = (side: "left" | "right") => {
    const portuguese = side === "left" || deck.rightLang === "pt-PT";
    return (
    <div className="space-y-2">
    <h3 aria-hidden>{side === "left" ? "Portuguese" : partner}</h3>
    <ul role="group" aria-label={side === "left" ? "Portuguese" : partner} className={cn("grid gap-3", deck.showEnglish ? "grid-cols-2" : "grid-cols-3")}>
      {(side === "left" ? left : right).map((pair) => {
        const matched = state.matched.includes(pair.id);
        const chosen = picked?.side === side && picked.id === pair.id;
        return (
          <li key={pair.id} className="flex">
            <button type="button" aria-pressed={chosen} aria-disabled={matched || undefined} onClick={() => choose(side, pair.id)}
              className={cn(TILE, "flex w-full flex-col items-center justify-center gap-2 border-2 border-r-4 border-b-[6px] bg-ivory p-2 text-center sm:text-lg", deck.showEnglish ? "min-h-28" : "aspect-[3/4]",
                portuguese ? "border-amber-rim px-1.5 py-6 text-spade sm:px-4" : "border-jade text-jade", chosen && "border-foreground bg-sun/30 ring-4 ring-sun focus-visible:outline-offset-4", matched && "opacity-60 shadow-none", last && !last.fits && last[side] === pair.id && "border-dashed border-brick ring-4 ring-brick focus-visible:outline-offset-4")}>
              {portuguese ? <Corners /> : pair.icon && <TilePicture name={pair.icon} size={52} />}
              <span lang={side === "left" ? "pt-PT" : deck.rightLang} className="font-bold">{pair[side]}</span>
              {side === "left" && deck.showEnglish && <span className="block text-base text-muted-foreground">{pair.en}</span>}
              {matched && <span className="sr-only">, matched</span>}
            </button>
          </li>
        );
      })}
    </ul>
    </div>
    );
  };
  return (
    <section className="space-y-5" aria-label="Word pairs">
      <p ref={top} tabIndex={-1} className="flex flex-wrap justify-between gap-x-6 outline-none">
        <span>{sprint ? `${joined} joined` : `Round ${round + 1} of ${rounds.length}`}</span>
        {sprint && <Clock onEnd={() => setTimeUp(true)} />}
      </p>
      <div className="grid items-start gap-6 md:grid-cols-2">{column("left")}{column("right")}</div>
      <div aria-live="polite" className="min-h-20 space-y-3">
        {last?.fits && <PairLine pair={find(last.left)}>{!sprint && find(last.left).clue && <p className="max-w-prose text-muted-foreground">{find(last.left).clue}</p>}</PairLine>}
        {last && !last.fits && <Miss pair={find(last.left)} rightLang={deck.rightLang} showAnswer={state.misses[last.left] > 1} />}
        {!last && <p className="text-muted-foreground">{picked ? "Now pick the tile that goes with it." : `Pick any tile to start.${spare > 0 ? ` ${spare} of the tiles under “${partner}” ${spare === 1 ? "doesn't" : "don't"} belong.` : ""}`}</p>}
      </div>
      {cleared && <Button ref={next} size="lg" onClick={() => { setRound(round + 1); setState({ ...state, last: null }); }}>Next round</Button>}
      <VoiceNotice outcome={outcome} />
    </section>
  );
}

/** A small tile-painter's flourish in each corner of a Portuguese tile. */
function Corners() {
  return ["top-1.5 left-1.5", "top-1.5 right-1.5 rotate-90", "right-1.5 bottom-1.5 rotate-180", "bottom-1.5 left-1.5 -rotate-90"].map((place) => (
    <svg key={place} viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.500" className={cn("absolute opacity-70", place)} aria-hidden>
      <path d="M1 15V1h14M4.500 11V4.500H11" /><circle cx="8.500" cy="8.500" r="1.500" fill="currentColor" stroke="none" />
    </svg>
  ));
}

function Miss({ pair, rightLang, showAnswer }: { pair: TileDeck["pairs"][number]; rightLang: TileDeck["rightLang"]; showAnswer: boolean }) {
  return (
    <p className="max-w-prose font-semibold">
      Not quite. {showAnswer
        ? <><span lang="pt-PT">{pair.left}</span> goes with <span lang={rightLang}>{pair.right}</span>.</>
        : pair.clue ?? <>Say <span lang="pt-PT">{pair.left}</span> aloud and try again.</>}
    </p>
  );
}

function Clock({ onEnd }: { onEnd: () => void }) {
  const [left, setLeft] = useState(SPRINT_SECONDS);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    const stop = Date.now() + SPRINT_SECONDS * 1000;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((stop - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) { clearInterval(timer); end.current(); }
    }, 250);
    return () => clearInterval(timer);
  }, []);
  return <span role="timer" className="font-board text-3xl tabular-nums">{left} s</span>;
}
