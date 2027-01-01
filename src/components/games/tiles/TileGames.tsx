"use client";

import "./collection.css";
import { personalPairs, vocabulary, type Entry } from "@/lib/game/personal-tiles";
import { Collection, TranslationDominoes } from "./Collection";
import { useEffect, useId, useRef, useSyncExternalStore, useState, type ComponentProps } from "react";
import { useCanHear } from "@/components/compete/useCanHear";
import { Button } from "@/components/ui/button";
import { stopSpeaking } from "@/lib/audio/client/speaker";
import { DECK_GROUPS, FRESH, DOMINO_SETS, SENTENCE_CHAINS, type TileDeck, type TileGame, type TilePair } from "@/lib/content/tiles";
import { MEMORY_SIZES, type MemoryFace } from "@/lib/game/tiles";
import { DominoGame } from "./DominoGame";
import { MemoryGame } from "./MemoryGame";
import { PairsGame, SPRINT_SECONDS } from "./PairsGame";

const GAMES: Record<TileGame, { title: string; how: string }> = {
  memory: { title: "Memory", how: "Turn over two cards at a time and find the ones that belong together." },
  pairs: { title: "Word pairs", how: "Everything is face up. Join each Portuguese tile to the one that goes with it." },
  dominoes: { title: "Dominoes", how: "Complete translations or link tiles to build Portuguese sentences." },
};
const FACES: Record<MemoryFace, string> = { pictures: "Pictures and words", words: "Words only", sound: "Sound" };

export function TileGames({ storageKey, decks, due, seed, serverVoice, startDomino }: { storageKey: string; decks: readonly TileDeck[]; due: readonly string[]; seed: number; serverVoice: boolean; startDomino: string }) {
  const [game, setGame] = useState<TileGame>("memory");
  const [deckId, setDeckId] = useState(decks[0].id);
  const [dominoId, setDominoId] = useState(startDomino);
  const [size, setSize] = useState<number>(6);
  const [wanted, setWanted] = useState<MemoryFace>("pictures");
  const [sprint, setSprint] = useState(false);
  const [deal, setDeal] = useState(0);
  /** How many new boards were asked for. Fresh decks move on to their next words each time. */
  const [turn, setTurn] = useState(0);
  /** Missed pairs from a memory game, practiced as word pairs. */
  const [review, setReview] = useState<TilePair[] | null>(null);
  const canHear = useCanHear(serverVoice);
  useEffect(() => stopSpeaking, []);

  const raw = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(storageKey); } catch { return "invalid"; }
  }, () => null);
  const parsed = readEntries(raw);
  const storageError = parsed === null;
  const entries = parsed ?? [];
  const examples = decks.find(entry => entry.id === "illustrated")!;
  const personal = { ...examples, id: "personal", title: "My collection", goal: "Match your own words and phrases.", pairs: personalPairs(entries, examples.pairs) };
  const available = entries.length ? [personal, ...decks] : decks;
  const bankDeck = decks.find(d => d.group === FRESH && d.id === dominoId);
  const translations = dominoId === "translations" || Boolean(bankDeck);
  const translationPairs = bankDeck?.deals
    ? bankDeck.deals[turn % bankDeck.deals.length].map(pair => ({ ...pair, left: pair.spoken, right: pair.en }))
    : entries.length ? personal.pairs : examples.pairs;
  function save(items: Entry[]) {
    try { localStorage.setItem(storageKey, JSON.stringify(items)); }
    catch { throw new Error("This browser could not store your collection."); }
    window.dispatchEvent(new Event("collection-change"));
    change(() => {
      setDeckId(items.length ? personal.id : examples.id);
      setDominoId("translations");
      setWanted("pictures");
    });
  }
  const chosen = available.find((entry) => entry.id === deckId) ?? decks[0];
  const deck = chosen.deals ? { ...chosen, pairs: chosen.deals[turn % chosen.deals.length] } : chosen;
  const priority = deckId === "personal" ? [personal.pairs[0].id] : due;
  const domino = [...DOMINO_SETS, ...SENTENCE_CHAINS].find((entry) => entry.id === dominoId) ?? DOMINO_SETS[0];
  const faces = (Object.keys(FACES) as MemoryFace[]).filter((face) => face !== "sound" || canHear);
  const face = faces.includes(wanted) ? wanted : "pictures";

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
  const goal = review ? "The pairs you missed." : game === "dominoes" ? translations ? "Choose the Portuguese half to complete each English domino." : ("goal" in domino ? domino.goal : "Build the sentence, one tile at a time.") : deck.goal;

  return (
    <div className="space-y-6">
      {storageError ? <p role="alert">Your saved collection could not be read. Built-in games are still available.</p> : <Collection entries={entries} save={save} />}
      <div role="group" aria-label="Game" className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(GAMES) as TileGame[]).map((id) => (
          <button key={id} type="button" aria-pressed={game === id} onClick={() => { if (game !== id || review) change(() => setGame(id)); }}
            className="space-y-1 border-2 bg-card p-4 text-left hover:border-tile aria-pressed:border-kiosk aria-pressed:bg-kiosk aria-pressed:text-white">
            <span aria-hidden className="flex h-24 items-center justify-center gap-1">
              {(id === "memory" ? ["blue","red"] : id === "pairs" ? ["gold","jade"] : ["ivory"]).map(name =>
                <span key={name} className={name === "ivory" ? "h-20 w-36 rounded-xl shadow-md" : "h-24 w-18 rounded-md shadow-md"}
                  style={{backgroundImage: `url(/images/tiles/${name}.webp)`, backgroundSize: name === "ivory" ? "113% 141%" : "cover", backgroundPosition: "center"}} />)}
            </span>
            <span className="block font-board text-2xl font-semibold">{GAMES[id].title}</span>
            <span className="block">{GAMES[id].how}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-4">
        {game === "dominoes" ? (
          <Field label="Pattern" wide value={dominoId} onChange={(event) => change(() => setDominoId(event.target.value))}>
              <option value="translations">Translation dominoes · {entries.length ? "My collection" : "Everyday words"}</option>
              <optgroup label="Vocabulary bank">
                {decks.filter(d => d.group === FRESH).map(d => <option key={d.id} value={d.id}>{d.title}</option>)}
              </optgroup>
              <optgroup label="Endless lines">{DOMINO_SETS.map((set) => <option key={set.id} value={set.id}>{set.level}: {set.title}</option>)}</optgroup>
              <optgroup label="Build a sentence">{SENTENCE_CHAINS.map((chain) => <option key={chain.id} value={chain.id}>{chain.level}: {chain.title}</option>)}</optgroup>
          </Field>
        ) : (
          <Field label="Deck" wide value={deckId} onChange={(event) => change(() => setDeckId(event.target.value))}>
              {DECK_GROUPS.map((group) => (
                <optgroup key={group} label={group}>{available.filter((entry) => entry.group === group).map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}</optgroup>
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

      {game === "memory" && <MemoryGame key={deal} deck={deck} count={size} face={face} seed={seed + deal} due={priority} onAgain={playAgain}
        onPractice={(pairs) => { fromEndScreen.current = true; change(() => { setGame("pairs"); setSprint(false); }); setReview(pairs); }} />}
      {game === "pairs" && <PairsGame key={deal} deck={review ? { ...deck, pairs: review } : deck} seed={seed + deal} due={priority} sprint={sprint} onAgain={playAgain} />}
      {game === "dominoes" && translations && <TranslationDominoes key={deal} pairs={translationPairs} seed={seed + deal} again={again} />}
      {game === "dominoes" && !translations && <DominoGame key={deal} deck={domino} seed={seed + deal} onAgain={playAgain} />}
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

function subscribe(refresh: () => void) {
  window.addEventListener("collection-change", refresh);
  return () => window.removeEventListener("collection-change", refresh);
}

function readEntries(raw: string | null) {
  try { return raw ? vocabulary.parse(JSON.parse(raw)) : []; }
  catch { return null; }
}
