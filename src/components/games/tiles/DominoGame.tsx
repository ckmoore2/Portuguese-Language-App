"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SpeakLine, VoiceNotice } from "@/components/audio/SpeakButton";
import { percent } from "@/components/SkillScores";
import { chainSentence } from "@/lib/content/tiles";
import { accuracy, scoreForMisses } from "@/lib/game/engine";
import { dealDominoes, isChain, isDone, joins, joinsNeeded, layDomino, phraseOf, type Domino, type DominoDeck } from "@/lib/game/tiles";
import { cn } from "@/lib/utils";
import { DOMINO, Result, TILE, useSay } from "./parts";

export function DominoGame({ deck, seed, onAgain }: { deck: DominoDeck; seed: number; onAgain: () => void }) {
  const [first] = useState(() => dealDominoes(deck, seed));
  const [table, setTable] = useState(first);
  const [scores, setScores] = useState<number[]>([]);
  /** Tiles tried at this join that didn't fit. */
  const [tried, setTried] = useState<number[]>([]);
  const { say, outcome } = useSay();

  const chain = isChain(deck) ? deck : null;
  const phrases = isChain(deck) ? [] : table.line.map((tile, i) => phraseOf(i === 0 ? first.open : table.line[i - 1].right, tile.left));
  const latest = phrases.at(-1);
  const step = table.line.length;
  // A laid tile leaves the hand, so move the keyboard to the new question.
  const question = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (step > 0) question.current?.focus({ preventScroll: true });
  }, [step]);
  const wrong = table.hand.find((tile) => tile.id === tried.at(-1));
  const fitting = table.hand.filter((tile) => joins(table, tile));

  function lay(tile: Domino) {
    if (tried.includes(tile.id)) return; // a double press isn't a second try
    const next = layDomino(deck, table, tile.id);
    if (next === table) return setTried([...tried, tile.id]);
    setTable(next);
    setScores([...scores, scoreForMisses(tried.length)]);
    setTried([]);
    if (!isChain(deck)) say(phraseOf(table.open, tile.left).pt);
    else say(isDone(deck, next) ? chainSentence(deck) : tile.right.pt);
  }

  const lesson = isChain(deck) ? undefined : deck.lesson;
  if (isDone(deck, table)) {
    return (
      <Result title="Line finished" onAgain={onAgain}
        miss={!isChain(deck) && lesson && scores.includes(0) ? { game: "dominoes", setId: deck.id } : null}>
        <p>You got {percent(accuracy(scores) ?? 0)}.</p>
        {chain
          ? <SpeakLine text={chainSentence(chain)} slow><p lang="pt-PT" className="text-xl font-semibold">{chainSentence(chain)}</p><p>{chain.en}</p></SpeakLine>
          : <ul className="space-y-3">{phrases.map((phrase, i) => <li key={i}><SpeakLine text={phrase.pt} slow><p><strong lang="pt-PT">{phrase.pt}</strong>, {phrase.en}</p></SpeakLine></li>)}</ul>}
        {lesson && <p><Link className="underline" href={`/learn/lesson/${lesson}`}>See the lesson for this pattern</Link></p>}
      </Result>
    );
  }
  return (
    <section className="space-y-5" aria-label="Dominoes">
      <p>{step} of {joinsNeeded(deck)} joined.</p>
      {chain && <p className="max-w-prose text-xl font-semibold">{chain.en}</p>}
      <div className="flex flex-wrap items-stretch gap-2 rounded-lg bg-kiosk p-4 text-white">
        <ol aria-label="Your line" className="contents">
          {step > (chain ? 0 : 3) && !chain && <li className="self-center" aria-label={`${step - 3} earlier tiles`}>…</li>}
          {chain && <li lang="pt-PT" className={cn(DOMINO, "flex items-center px-4 font-semibold")}>{chain.starter}</li>}
          {table.line.slice(chain ? 0 : -3).map((tile) => <li key={tile.id} className={cn(DOMINO, "max-w-full shrink-0")}><Halves tile={tile} chain={Boolean(chain)} /></li>)}
        </ol>
        {step === 0 && !chain && <p lang="pt-PT" className={cn(DOMINO, "flex items-center px-4 font-semibold")}>{table.open.pt}</p>}
        <p ref={question} tabIndex={-1} className="flex-1 basis-48 self-center rounded-xl border-2 border-dashed border-sun px-3 py-2">{chain ? "What comes next?" : <>What can follow <strong lang="pt-PT">{table.open.pt}</strong>, “{table.open.en}…”?</>}</p>
      </div>
      <ul role="group" aria-label="Your tiles" className="grid gap-3 sm:grid-cols-2">
        {table.hand.map((tile) => {
          const missed = tried.includes(tile.id);
          return (
            <li key={tile.id}>
              <button type="button" aria-disabled={missed || undefined} onClick={() => lay(tile)}
                className={cn(TILE, DOMINO, "h-full w-full", missed && "border-brick opacity-70")}>
                <Halves tile={tile} chain={Boolean(chain)} />
              </button>
            </li>
          );
        })}
      </ul>
      <div aria-live="polite" className="min-h-20 space-y-3">
        {tried.length > 0
          ? <p className="max-w-prose font-semibold">Not quite. {tried.length > 1
            ? <>This one fits: <span lang="pt-PT">{chain ? fitting[0].right.pt : fitting[0].left.pt}</span></>
            : isChain(deck) ? `${wrong && wrong.id >= deck.links.length ? `${deck.extras[wrong.id - deck.links.length].note} ` : ""}${deck.links[step].clue}` : deck.clues[table.open.fit]}</p>
          : latest
            ? <SpeakLine text={latest.pt} slow><p><strong lang="pt-PT">{latest.pt}</strong>, {latest.en}</p></SpeakLine>
            : isChain(deck) && step > 0
              ? <p className="max-w-prose">{deck.links[step - 1].note}</p>
              : <p className="text-muted-foreground">{chain ? "Pick the tile that continues the sentence. Two of them don't belong." : "Pick a tile whose left half can come next. Its right half starts the next phrase."}</p>}
      </div>
      <VoiceNotice outcome={outcome} />
    </section>
  );
}

/** Both halves of a tile. In a sentence chain the left half names the piece, and the right half is the Portuguese. */
function Halves({ tile, chain }: { tile: Domino; chain: boolean }) {
  const half = "flex min-w-0 items-center justify-center px-3 text-center";
  return (
    <>
      <span lang={chain ? undefined : "pt-PT"} className={cn(half, chain ? "text-base text-muted-foreground" : "font-semibold")}>{tile.left.pt}</span>
      <span className="sr-only">, then </span>
      <span aria-hidden className="my-1.5 w-[2.5px] shrink-0 rounded-full bg-[#1a1a1a]" />
      <span lang="pt-PT" className={cn(half, "font-semibold")}>{tile.right.pt}</span>
    </>
  );
}
