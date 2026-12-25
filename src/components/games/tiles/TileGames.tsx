"use client";

import { useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { useCanHear } from "@/components/compete/useCanHear";
import { Button } from "@/components/ui/button";
import { stopSpeaking } from "@/lib/audio/client/speaker";
import { DECK_GROUPS, DOMINO_SETS, SENTENCE_CHAINS, type TileDeck, type TileGame, type TilePair } from "@/lib/content/tiles";
import { MEMORY_SIZES, type MemoryFace } from "@/lib/game/tiles";
import { DominoGame } from "./DominoGame";
import { MemoryGame } from "./MemoryGame";
import { PairsGame, SPRINT_SECONDS } from "./PairsGame";

const GAMES: Record<TileGame, { title: string; how: string }> = {
  memory: { title: "Memory", how: "Turn over two cards at a time and find the ones that belong together." },
  pairs: { title: "Word pairs", how: "Everything is face up. Join each tile on the left to one on the right." },
  dominoes: { title: "Dominoes", how: "Lay tiles end to end so each join is correct Portuguese." },
};
const FACES: Record<MemoryFace, string> = { words: "Words", pictures: "Pictures", sound: "Sound" };

export function TileGames({ decks, due, seed, serverVoice, startDomino }: { decks: readonly TileDeck[]; due: readonly string[]; seed: number; serverVoice: boolean; startDomino: string }) {
  const [game, setGame] = useState<TileGame>("memory");
  const [deckId, setDeckId] = useState(decks[0].id);
  const [dominoId, setDominoId] = useState(startDomino);
  const [size, setSize] = useState<number>(6);
  const [wanted, setWanted] = useState<MemoryFace>("words");
  const [sprint, setSprint] = useState(false);
  const [deal, setDeal] = useState(0);
  /** How many new boards were asked for. Fresh decks move on to their next words each time. */
  const [turn, setTurn] = useState(0);
  /** Missed pairs from a memory game, practiced as word pairs. */
  const [review, setReview] = useState<TilePair[] | null>(null);
  const canHear = useCanHear(serverVoice);
  useEffect(() => stopSpeaking, []);

  const chosen = decks.find((entry) => entry.id === deckId) ?? decks[0];
  const deck = chosen.deals ? { ...chosen, pairs: chosen.deals[turn % chosen.deals.length] } : chosen;
  const domino = [...DOMINO_SETS, ...SENTENCE_CHAINS].find((entry) => entry.id === dominoId) ?? DOMINO_SETS[0];
  const faces = (Object.keys(FACES) as MemoryFace[]).filter((face) => (face === "pictures" ? deck.pictures : face === "sound" ? canHear : true));
  const face = faces.includes(wanted) ? wanted : "words";

  /** Any change deals again, so a half-played board never carries over. */
  function change(apply: () => void) {
    stopSpeaking();
    apply();
    setReview(null);
    setDeal((n) => n + 1);
  }
  const again = () => change(() => setTurn((n) => n + 1));

  // The end screen's buttons vanish with the old game, so take the keyboard to the new one.
  const board = useRef<HTMLParagraphElement>(null);
  const fromEndScreen = useRef(false);
  useEffect(() => {
    if (fromEndScreen.current) board.current?.focus();
    fromEndScreen.current = false;
  }, [deal]);
  function playAgain() {
    fromEndScreen.current = true;
    again();
  }
  const goal = review ? "The pairs you missed." : game === "dominoes" ? ("goal" in domino ? domino.goal : "Build the sentence, one tile at a time.") : deck.goal;

  return (
    <div className="space-y-6">
      <div role="group" aria-label="Game" className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(GAMES) as TileGame[]).map((id) => (
          <button key={id} type="button" aria-pressed={game === id} onClick={() => { if (game !== id || review) change(() => setGame(id)); }}
            className="space-y-1 border-2 bg-card p-4 text-left hover:border-tile aria-pressed:border-kiosk aria-pressed:bg-kiosk aria-pressed:text-white">
            <span className="block font-board text-2xl font-semibold">{GAMES[id].title}</span>
            <span className="block">{GAMES[id].how}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        {game === "dominoes" ? (
          <Field label="Pattern" wide value={dominoId} onChange={(event) => change(() => setDominoId(event.target.value))}>
              <optgroup label="Endless lines">{DOMINO_SETS.map((set) => <option key={set.id} value={set.id}>{set.level}: {set.title}</option>)}</optgroup>
              <optgroup label="Build a sentence">{SENTENCE_CHAINS.map((chain) => <option key={chain.id} value={chain.id}>{chain.level}: {chain.title}</option>)}</optgroup>
          </Field>
        ) : (
          <Field label="Deck" wide value={deckId} onChange={(event) => change(() => setDeckId(event.target.value))}>
              {DECK_GROUPS.map((group) => (
                <optgroup key={group} label={group}>{decks.filter((entry) => entry.group === group).map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}</optgroup>
              ))}
          </Field>
        )}
        {game === "memory" && (
          <>
            <Field label="Pairs" value={size} onChange={(event) => change(() => setSize(Number(event.target.value)))}>
                {MEMORY_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
            </Field>
            <Field label="Cards show" value={face} onChange={(event) => change(() => setWanted(event.target.value as MemoryFace))}>
                {faces.map((id) => <option key={id} value={id}>{FACES[id]}</option>)}
            </Field>
          </>
        )}
        {game === "pairs" && (
          <Field label="Pace" value={sprint ? "sprint" : "calm"} onChange={(event) => change(() => setSprint(event.target.value === "sprint"))}>
              <option value="calm">No clock</option>
              <option value="sprint">{SPRINT_SECONDS}-second sprint</option>
          </Field>
        )}
        <Button variant="outline" onClick={again}>Deal again</Button>
      </div>
      <p ref={board} tabIndex={-1} className="max-w-prose outline-none">{goal}</p>

      {game === "memory" && <MemoryGame key={deal} deck={deck} count={size} face={face} seed={seed + deal} due={due} onAgain={playAgain}
        onPractice={(pairs) => { fromEndScreen.current = true; change(() => { setGame("pairs"); setSprint(false); }); setReview(pairs); }} />}
      {game === "pairs" && <PairsGame key={deal} deck={review ? { ...deck, pairs: review } : deck} seed={seed + deal} due={due} sprint={sprint} onAgain={playAgain} />}
      {game === "dominoes" && <DominoGame key={deal} deck={domino} seed={seed + deal} onAgain={playAgain} />}
    </div>
  );
}

function Field({ label, wide = false, ...select }: { label: string; wide?: boolean } & Omit<ComponentProps<"select">, "id" | "className">) {
  const id = useId();
  return (
    <div className={wide ? "min-w-0 grow basis-64 space-y-1" : "space-y-1"}>
      <label htmlFor={id} className="block font-semibold">{label}</label>
      <select id={id} className="h-11 w-full min-w-0 border-2 bg-card px-3" {...select} />
    </div>
  );
}
