"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SpeakLine } from "@/components/audio/SpeakButton";
import { Button } from "@/components/ui/button";
import { microphoneProblem, openMicrophone } from "@/lib/audio/client/recorder";
import { stopSpeaking } from "@/lib/audio/client/speaker";
import { ALOUD_ROUNDS, type AloudTask } from "@/lib/content/aloud";
import type { Example } from "@/lib/content/lessons";

/** `url` is null when they spoke without recording. Recordings stay in the page and go when it closes. */
interface Take {
  seconds: number;
  url: string | null;
}

type Stage = "ready" | "opening" | "speaking" | "saving";

const SETTLE_MS = 600;

const ADVICE = [
  "Say it however you can. Short sentences and pauses are fine.",
  "Say the same thing again, with fewer stops.",
  "Same message, last time. Keep going, even with a mistake.",
];

/** One message, said three times in less and less time. Not scored and not saved. */
export function AloudView({ task, lines, onDone }: { task: AloudTask; lines: readonly Example[]; onDone: () => void }) {
  const [takes, setTakes] = useState<Take[]>([]);
  const [stage, setStage] = useState<Stage>("ready");
  const [problem, setProblem] = useState<string | null>(null);
  const [left, setLeft] = useState<number>(ALOUD_ROUNDS[0]);
  const microphone = useRef<Awaited<ReturnType<typeof openMicrophone>> | null>(null);
  const startedAt = useRef(0);
  const urls = useRef<string[]>([]);
  const alive = useRef(true);
  const heading = useRef<HTMLHeadingElement>(null);
  const turnLine = useRef<HTMLParagraphElement>(null);
  const moved = useRef(false);
  const stopButton = useRef<HTMLButtonElement>(null);
  const round = takes.length;
  const limit = ALOUD_ROUNDS[round];

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      microphone.current?.cancel();
      microphone.current = null;
      urls.current.forEach((url) => URL.revokeObjectURL(url));
      urls.current = [];
    };
  }, []);

  useEffect(() => {
    if (stage === "speaking") stopButton.current?.focus();
  }, [stage]);
  // The button they pressed is gone, so say where they are now. Nothing takes focus on arrival.
  useEffect(() => {
    if (moved.current) (heading.current ?? turnLine.current)?.focus();
  }, [round]);

  useEffect(() => {
    if (stage !== "speaking") return;
    const tick = () => {
      const remaining = limit - (Date.now() - startedAt.current) / 1000; // clock time, so a slow tab doesn't stretch the turn
      setLeft(Math.max(0, Math.ceil(remaining)));
      if (remaining <= 0) void finish();
    };
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, limit]);

  async function start(recorded: boolean) {
    stopSpeaking(); // otherwise the microphone records the model voice
    setProblem(null);
    setStage("opening");
    if (recorded) {
      try {
        const opened = await openMicrophone();
        if (!alive.current) return opened.cancel();
        microphone.current = opened;
      } catch (error) {
        if (!alive.current) return;
        setProblem(microphoneProblem(error, "start without recording"));
        return setStage("ready");
      }
    }
    stopSpeaking(); // a line may have been played while the browser asked for permission
    startedAt.current = Date.now();
    setLeft(limit);
    setStage("speaking");
  }

  async function finish() {
    if (!startedAt.current) return; // the clock and the button can both end a turn
    const seconds = Math.min(limit, Math.max(1, Math.round((Date.now() - startedAt.current) / 1000)));
    startedAt.current = 0;
    setStage("saving");
    const active = microphone.current;
    microphone.current = null;
    let url: string | null = null;
    try {
      const blob = await active?.stop();
      if (!alive.current) return;
      if (blob?.size) {
        url = URL.createObjectURL(blob);
        urls.current.push(url);
      }
    } catch {
      if (!alive.current) return; // the turn still counts without its recording
    }
    moved.current = true;
    setTakes((all) => [...all, { seconds, url }]);
    // The start button appears where the stop button was. Wait, so a late press doesn't start the next turn.
    setTimeout(() => { if (alive.current) setStage("ready"); }, SETTLE_MS);
  }

  function again() {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
    setTakes([]);
    setLeft(ALOUD_ROUNDS[0]);
  }

  if (round === ALOUD_ROUNDS.length) {
    const compare = [
      { label: "First time", take: takes[0] },
      { label: "Last time", take: takes[round - 1] },
    ];
    const recorded = compare.every(({ take }) => take.url);
    return (
      <section className="space-y-6">
        <h2 ref={heading} tabIndex={-1} className="outline-none">You said it three times</h2>
        <p className="max-w-prose">
          {recorded
            ? "Play the first and the last. Did you stop less often? Did you still cover all three points?"
            : "Was the last time easier than the first? Next time, record it and you can compare them."}
        </p>
        <ul className="space-y-4">
          {compare.map(({ label, take }) => (
            <li key={label} className="space-y-2">
              <p className="font-semibold">{label}: {take.seconds} {take.seconds === 1 ? "second" : "seconds"}</p>
              {take.url && <audio controls src={take.url} aria-label={label} className="w-full max-w-sm" />}
            </li>
          ))}
        </ul>
        <p className="max-w-prose text-muted-foreground">
          This isn&apos;t scored, because the app can&apos;t judge free speech fairly.{recorded && " Your recordings never left this device, and they're gone when you leave this page."}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" onClick={onDone}>Back to lessons</Button>
          <Button size="lg" variant="outline" onClick={again}>Go again</Button>
        </div>
      </section>
    );
  }

  const speaking = stage === "speaking";
  const waiting = stage === "opening" || stage === "saving";
  return (
    <section className="space-y-6">
      <header className="space-y-3">
        <h2>{task.title}</h2>
        <p className="max-w-prose text-xl">{task.prompt}</p>
        {round === 0 && !speaking && (
          <p className="max-w-prose">You&apos;ll say the same thing three times, in {ALOUD_ROUNDS[0]}, {ALOUD_ROUNDS[1]} and then {ALOUD_ROUNDS[2]} seconds. Try to stop less often each time.</p>
        )}
      </header>
      <div className="space-y-2">
        <h3>Cover these in Portuguese</h3>
        <ul className="list-disc space-y-1 pl-5">{task.cues.map((cue) => <li key={cue}>{cue}</li>)}</ul>
      </div>
      {round === 0 && !speaking && (
        <div className="space-y-3">
          <h3>Lines that may help</h3>
          <p>They disappear when you start.</p>
          <ul className="space-y-4">
            {lines.map(({ pt, en }) => (
              <li key={pt}><SpeakLine text={pt} slow><p lang="pt-PT" className="text-xl font-semibold">{pt}</p><p>{en}</p></SpeakLine></li>
            ))}
          </ul>
        </div>
      )}
      <div className="space-y-4 border-l-4 border-sun bg-card p-5">
        <p ref={turnLine} tabIndex={-1} className="font-semibold outline-none">Turn {round + 1} of {ALOUD_ROUNDS.length}: {limit} seconds</p>
        <p className="max-w-prose">{ADVICE[round]}</p>
        {speaking && <p role="timer" aria-label={`${left} seconds left`} className="font-board text-8xl font-semibold tabular-nums">{left}</p>}
        <div className="flex flex-wrap items-center gap-4">
          {speaking ? (
            <button ref={stopButton} type="button" onClick={finish} className="inline-flex h-14 items-center gap-3 rounded-full bg-brick px-6 text-lg font-semibold text-white">
              <Square size={20} aria-hidden />I&apos;ve finished
            </button>
          ) : (
            <>
              <button type="button" disabled={waiting} onClick={() => start(true)}
                className="inline-flex h-14 items-center gap-3 rounded-full bg-sun px-6 text-lg font-semibold text-foreground hover:bg-foreground hover:text-white disabled:opacity-60">
                <Mic size={22} aria-hidden />Record and start
              </button>
              <Button variant="ghost" disabled={waiting} onClick={() => start(false)}>Start without recording</Button>
            </>
          )}
        </div>
        <p role="alert" className="text-brick empty:hidden">{problem}</p>
      </div>
      {!speaking && <Button variant="outline" onClick={onDone}>Back to lessons</Button>}
    </section>
  );
}
