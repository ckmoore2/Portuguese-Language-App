"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { playMove, refreshMatch, sayInMatch } from "@/app/compete/actions";
import { SpeakButton, SpeakLine, VoiceNotice } from "@/components/audio/SpeakButton";
import { Button, buttonVariants } from "@/components/ui/button";
import { speak, stopSpeaking, type SpeakOutcome } from "@/lib/audio/client/speaker";
import type { MatchView } from "@/lib/compete/present";
import { GAME_INFO, hasListening, PHRASES, type Action, type Feedback, type PlayView } from "@/lib/compete/types";
import { BoardGame, DominoesGame, HangmanGame, PairsGame, WordGame, WordMatchGame } from "./boards";
import { QuestionCard } from "./QuestionCard";
import { useCanHear } from "./useCanHear";
import { VoiceClip } from "./VoiceClip";

const REFRESH_MS = 10_000;

export function MatchPlay({ initial, serverVoice }: { initial: MatchView; serverVoice: boolean }) {
  const [match, setMatch] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Goes up with every reply. It resets the clock and answer fields, while cards and keys keep keyboard focus. */
  const [turn, setTurn] = useState(0);
  const sending = useRef(false);
  const canHear = useCanHear(serverVoice);
  const { view, entrants } = match;
  const waiting = Boolean(view?.done) && !match.over && match.size > 1;

  async function run(call: () => Promise<MatchView | null>) {
    if (sending.current) return; // one move at a time, so a double tap can't answer the next question
    sending.current = true;
    setBusy(true);
    setFailed(false);
    try {
      const next = await call();
      if (next) {
        setMatch(next);
        setTurn((n) => n + 1);
      }
    } catch {
      setFailed(true);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  const send = (action: Action | { type: "start" }) => run(() => playMove(match.id, action));

  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) void refreshMatch(match.id).then((next) => next && setMatch(next), () => undefined);
    }, REFRESH_MS);
    return () => window.clearInterval(timer);
  }, [waiting, match.id]);

  return (
    <div className="space-y-8">
      {match.code && !match.over && entrants.length + match.left < match.size && (
        <p className="max-w-prose border-l-4 border-sun bg-card px-4 py-3">Send your friends this code: <strong className="font-board text-2xl tracking-widest">{match.code}</strong>. They enter it on the Compete page.</p>
      )}
      {!view?.done && !match.over && <p><strong>Finish by {match.closes}.</strong>{match.ranked && " Not finishing counts as a loss."}</p>}
      {!view?.done && !match.over && match.ranked && canHear === false && hasListening(match.game, match.settings.direction) && (
        <p role="alert" className="max-w-prose border-l-4 border-brick bg-card px-4 py-3">This match has listening questions, and this device has no voice from Portugal to read them. Play it on another device if you can.</p>
      )}
      {failed && <p role="alert" className="text-brick">That didn&apos;t go through. Check your connection and try again.</p>}

      {!view && !match.over && (
        <Button size="lg" disabled={busy} onClick={() => void send({ type: "start" })}>Start</Button>
      )}
      {!view && match.over && <p>This match ended before you played.</p>}
      {view && !view.done && match.over && <p>Time ran out before you finished this game, so it has no result.</p>}
      {view && !view.done && !match.over && <Game canRead={!match.ranked} turn={turn} view={view} busy={busy} matchId={match.id} send={send} onMatch={(next) => { setMatch(next); setTurn((n) => n + 1); }} />}
      {view?.done && <Result match={match} view={view} />}

      <Players match={match} />
      {match.size > 1 && (view?.done || match.over) && (
        <section className="space-y-3">
          <h2>Say something</h2>
          <div className="flex flex-wrap gap-2">
            {PHRASES.map((phrase) => (
              <Button key={phrase.id} variant="outline" disabled={busy} title={phrase.en} onClick={() => void run(() => sayInMatch(match.id, phrase.id))}><span lang="pt-PT">{phrase.pt}</span></Button>
            ))}
          </div>
        </section>
      )}
      <Link href="/compete" className={buttonVariants({ variant: "outline", size: "lg" })}>Back to games</Link>
    </div>
  );
}

interface GameProps {
  /** Whether a listening question may show its words when the audio can't play. Not in ranked play, where it would be easier. */
  canRead: boolean;
  turn: number;
  view: PlayView;
  busy: boolean;
  matchId: string;
  send: (action: Action) => Promise<void>;
  onMatch: (match: MatchView) => void;
}

function Game({ canRead, turn, view, busy, matchId, send, onMatch }: GameProps) {
  return (
    <section className="space-y-5" aria-label={GAME_INFO[view.game].title}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        {/* Card and word games are only scored at the end, so a running 0 would mislead. */}
        {!view.cards && !view.wordPairs && !view.dominoes && !view.word && !view.hangman && <p className="font-board text-3xl">{view.game === "board" ? `Stop ${view.score} of ${view.board?.length}` : `${view.score} points`}</p>}
        {view.progress && <p>{view.progress.at} of {view.progress.of}</p>}
        {view.msLeft !== null && <Clock key={turn} ms={view.msLeft} onEnd={() => void send({ type: "tick" })} />}
      </div>
      {view.feedback && <FeedbackLine feedback={view.feedback} />}
      {view.board && <BoardGame board={view.board} busy={busy} onStep={(steps) => void send({ type: "step", steps })} />}
      {view.question?.kind === "listen" && <AutoPlay key={`play-${turn}`} text={view.question.prompt} canRead={canRead} />}
      {view.question && <QuestionCard key={`ask-${turn}`} question={view.question} busy={busy} onAnswer={(value) => void send({ type: "answer", value })} />}
      {view.cards && <PairsGame cards={view.cards} missed={view.missed} onFlip={(card) => void send({ type: "flip", card })} />}
      {view.wordPairs && <WordMatchGame wordPairs={view.wordPairs} busy={busy} onPair={(left, right) => void send({ type: "pair", left, right })} />}
      {view.dominoes && <DominoesGame dominoes={view.dominoes} busy={busy} onPlace={(tile) => void send({ type: "place", tile })} />}
      {view.word && <WordGame key={`word-${turn}`} word={view.word} busy={busy} onGuess={(word) => void send({ type: "guess", word })} />}
      {view.hangman && <HangmanGame hangman={view.hangman} onLetter={(letter) => void send({ type: "letter", letter })} />}
      {view.line && (
        <>
          <SpeakLine text={view.line.text} slow><p lang="pt-PT" className="font-board text-3xl">{view.line.text}</p></SpeakLine>
          <VoiceClip matchId={matchId} onDone={(result) => { if (result.match) onMatch(result.match); }} />
        </>
      )}
    </section>
  );
}

/** Counts down between replies. The server keeps the real time; this only shows it. */
function Clock({ ms, onEnd }: { ms: number; onEnd: () => void }) {
  const [left, setLeft] = useState(ms);
  const end = useRef(onEnd);
  useEffect(() => { end.current = onEnd; });
  useEffect(() => {
    const finish = performance.now() + ms;
    const timer = window.setInterval(() => {
      const now = Math.max(0, finish - performance.now());
      setLeft(now);
      if (now > 0) return;
      window.clearInterval(timer);
      end.current();
    }, 200);
    return () => window.clearInterval(timer);
  }, [ms]);
  return <p role="timer" className="font-board text-3xl tabular-nums">{Math.ceil(left / 1000)} seconds</p>;
}

function AutoPlay({ text, canRead }: { text: string; canRead: boolean }) {
  const [outcome, setOutcome] = useState<SpeakOutcome | null>(null);
  useEffect(() => {
    let current = true;
    void speak(text).then((result) => current && setOutcome(result));
    return () => {
      current = false;
      stopSpeaking();
    };
  }, [text]);
  return (
    <div className="space-y-2">
      <VoiceNotice outcome={outcome} />
      {canRead && (outcome === "no_voice" || outcome === "failed") && <p>Read it instead: <span lang="pt-PT" className="font-board text-3xl">{text}</span></p>}
    </div>
  );
}

function FeedbackLine({ feedback }: { feedback: Feedback }) {
  return (
    <div aria-live="polite" className={feedback.right ? "flex flex-wrap items-center gap-3 border-l-4 border-kiosk bg-card px-4 py-2" : "border-l-4 border-brick bg-card px-4 py-2"}>
      {feedback.right && feedback.en && <SpeakButton text={feedback.answer} />}
      <span>
        <strong>{feedback.right ? "Right." : "Not this time."}</strong>{" "}
        <span lang={feedback.en ? "pt-PT" : undefined}>{feedback.answer}</span>{feedback.en && <>: {feedback.en}</>}
        {feedback.source && <> <a className="underline" href={feedback.source.url} target="_blank" rel="noreferrer">{feedback.source.label}</a></>}
      </span>
    </div>
  );
}

function Result({ match, view }: { match: MatchView; view: PlayView }) {
  const me = match.entrants.find((entrant) => entrant.isMe);
  const alone = match.over && match.entrants.length + match.left < 2;
  const headline =
    match.size === 1 ? "Finished"
    : !match.over ? "Finished. Waiting for the others"
    : alone ? "Nobody joined in time"
    : !me?.place ? "Finished"
    : me.place === 1 ? (!match.drawn ? "You won" : match.size === 2 ? "A draw" : "You tied for first") : `You came ${["", "first", "second", "third"][me.place] ?? `number ${me.place}`}`;
  return (
    <section className="space-y-3" aria-live="polite">
      <h2>{headline}</h2>
      <p className="font-board text-4xl">{view.game === "board" ? `${view.score} stops` : `${view.score} points`}</p>
      {view.feedback?.en && (
        <div className="flex items-center gap-3">
          <SpeakButton text={view.feedback.answer} />
          <p><strong lang="pt-PT">{view.feedback.answer}</strong>: {view.feedback.en}</p>
        </div>
      )}
      {me?.ratingChange !== null && me?.ratingChange !== undefined && <p>Rating {me.ratingChange >= 0 ? `up ${me.ratingChange}` : `down ${-me.ratingChange}`}.</p>}
      {match.size > 1 && !match.over && <p>This page updates by itself. You can leave and come back: results are in your matches.</p>}
    </section>
  );
}

function Players({ match }: { match: MatchView }) {
  if (match.size === 1) return null;
  const open = match.size - match.entrants.length - match.left;
  const rows = [...match.entrants].sort((a, b) => (a.place ?? 99) - (b.place ?? 99) || b.score - a.score);
  return (
    <section className="space-y-3">
      <h2>Players</h2>
      <ul className="max-w-2xl divide-y border-y">
        {rows.map((player) => {
          const phrase = PHRASES.find((entry) => entry.id === player.phrase);
          return (
            <li key={player.name} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3">
              <span><strong><span lang="pt-PT">{player.name}</span>{player.isMe && " (you)"}</strong>{phrase && <span lang="pt-PT">: “{phrase.pt}”</span>}</span>
              <span>{player.finished ? `${player.score} points` : match.over ? (player.started ? "Didn't finish" : "Didn't play") : player.started ? `Playing, ${player.score} so far` : "Not started"}</span>
            </li>
          );
        })}
      </ul>
      {match.left > 0 && <p>{match.left === 1 ? "One player has" : `${match.left} players have`} left the games. Their result still counts here, without their name.</p>}
      {open > 0 && !match.over && <p>{open === 1 ? "One place is" : `${open} places are`} still open. You can play now; whoever joins gets the same questions. The match closes {match.closes}. Anyone who joins late gets at least 12 hours.</p>}
    </section>
  );
}
