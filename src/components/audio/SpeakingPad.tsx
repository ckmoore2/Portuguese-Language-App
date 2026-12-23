"use client";

import { Ear, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { startRecording, type Recording } from "@/lib/audio/client/recorder";
import { speakToEnd, stopSpeaking, type SpeakOutcome } from "@/lib/audio/client/speaker";
import { VoiceNotice } from "./SpeakButton";
import type { SpeechAssessment } from "@/lib/audio/types";
import { transcriptContains } from "@/lib/language/ptpt";
import { SPEECH_PASS_SCORE } from "@/lib/standards";
import { cn } from "@/lib/utils";

/** passed is null when the learner rated themselves or skipped. */
export type SpeakingResult = { passed: boolean | null; /** They recorded it and listened back, with no service to score it. */ selfRated?: boolean };

interface Props {
  /** The text to read aloud, or one valid answer when `mustInclude` is set. */
  reference: string;
  /** Offers to play this first, then opens the microphone. Leave it out when hearing it would give away the answer. */
  model?: string;
  /** Free answers pass when every one of these phrases was heard, whatever words surround them. */
  mustInclude?: readonly string[];
  onResult: (result: SpeakingResult) => void;
  /** The round is over: hide the controls but keep the score on screen to learn from. */
  finished?: boolean;
}

type State =
  | { step: "idle" | "listening" | "starting" | "recording" | "checking" }
  | { step: "scored"; assessment: SpeechAssessment }
  | { step: "heard"; transcript: string; missing: string[] }
  | { step: "self_check"; playbackUrl: string }
  | { step: "error"; message: string };

export function SpeakingPad({ reference, model, mustInclude, onResult, finished = false }: Props) {
  const [state, setState] = useState<State>({ step: "idle" });
  const [noVoice, setNoVoice] = useState<SpeakOutcome | null>(null);
  const [echoing, setEchoing] = useState(false);
  const recordButton = useRef<HTMLButtonElement>(null);
  const session = useRef<Awaited<ReturnType<typeof startRecording>> | null>(null);
  const alive = useRef(true);
  /** Goes up when the learner skips, so a slow result can't arrive after they've moved on. */
  const attempt = useRef(0);
  const playbackUrl = state.step === "self_check" ? state.playbackUrl : null;

  useEffect(() => {
    if (playbackUrl) return () => URL.revokeObjectURL(playbackUrl);
  }, [playbackUrl]);

  const recording = state.step === "recording";
  // The button they pressed is gone by the time the microphone opens, so hand focus to Stop.
  useEffect(() => {
    if (recording && echoing) recordButton.current?.focus();
  }, [recording, echoing]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      session.current?.cancel();
    };
  }, []);

  function skip() {
    attempt.current++;
    if (state.step === "listening") stopSpeaking();
    session.current?.cancel();
    session.current = null;
    setState({ step: "idle" });
    onResult({ passed: null });
  }

  async function listenThenRepeat(text: string) {
    const mine = ++attempt.current;
    setNoVoice(null);
    setState({ step: "listening" });
    const outcome = await speakToEnd(text);
    if (!alive.current || mine !== attempt.current) return;
    if (outcome === "played") return start(true);
    setState({ step: "idle" });
    if (outcome !== "stopped") setNoVoice(outcome);
  }

  async function start(afterModel = false) {
    const mine = ++attempt.current;
    setNoVoice(null);
    setEchoing(afterModel);
    setState({ step: "starting" });
    stopSpeaking(); // otherwise the microphone records the model voice
    try {
      const started = await startRecording(() => void finish());
      if (!alive.current || mine !== attempt.current) return started.cancel();
      session.current = started;
      setState({ step: "recording" });
    } catch (error) {
      if (!alive.current || mine !== attempt.current) return;
      const blocked = error instanceof DOMException && error.name === "NotAllowedError";
      setState({
        step: "error",
        message: blocked
          ? "The microphone is blocked. Allow it in your browser's site settings, or skip speaking for now."
          : "No microphone was found. Connect one, or skip speaking for now.",
      });
    }
  }

  async function finish() {
    const active = session.current;
    if (!active) return;
    session.current = null;
    const mine = attempt.current;
    const current = () => alive.current && mine === attempt.current;
    setState({ step: "checking" });
    try {
      await check(await active.stop(), current);
    } catch {
      if (current()) setState({ step: "error", message: "The recording couldn't be checked. Try again." });
    }
  }

  async function check({ wav, playbackUrl }: Recording, current: () => boolean) {
    const form = new FormData();
    form.append("audio", new File([wav], "speech.wav", { type: "audio/wav" }));
    if (!mustInclude) form.append("reference", reference);
    const response = await fetch("/api/audio/transcribe", { method: "POST", body: form });
    if (!current()) return URL.revokeObjectURL(playbackUrl);
    if (response.status === 503) return setState({ step: "self_check", playbackUrl });
    URL.revokeObjectURL(playbackUrl);
    const body = (await response.json()) as { message?: string; transcript?: string; assessment?: SpeechAssessment };
    if (!current()) return;
    if (!response.ok) return setState({ step: "error", message: body.message ?? "The recording couldn't be checked. Try again." });

    if (body.assessment) {
      setState({ step: "scored", assessment: body.assessment });
      onResult({ passed: body.assessment.score >= SPEECH_PASS_SCORE });
    } else if (mustInclude) {
      const transcript = body.transcript ?? "";
      const missing = mustInclude.filter((phrase) => !transcriptContains(transcript, phrase));
      setState({ step: "heard", transcript, missing });
      onResult({ passed: missing.length === 0 });
    }
  }

  const busy = state.step === "listening" || state.step === "checking" || state.step === "starting";
  return (
    <div className="space-y-4">
      {!finished && <div className="flex flex-wrap items-center gap-4">
        {model && !recording && (
          <button type="button" disabled={busy} onClick={() => listenThenRepeat(model)}
            className="inline-flex h-14 items-center gap-3 rounded-full bg-tile px-6 text-lg font-semibold text-white hover:bg-foreground disabled:opacity-60">
            <Ear size={22} aria-hidden />
            {state.step === "listening" ? "Listen…" : "Listen, then repeat"}
          </button>
        )}
        <button
          ref={recordButton}
          type="button"
          disabled={busy}
          onClick={recording ? finish : () => start()}
          className={cn(
            "inline-flex h-14 items-center gap-3 rounded-full px-6 text-lg font-semibold disabled:opacity-60",
            recording ? "bg-brick text-white" : "bg-sun text-foreground hover:bg-foreground hover:text-white",
          )}
        >
          {recording ? <Square size={20} aria-hidden /> : <Mic size={22} aria-hidden />}
          {recording ? "Stop recording" : state.step === "checking" ? "Checking…" : state.step === "idle" || state.step === "listening" || state.step === "starting" ? "Record" : "Record again"}
        </button>
        <Button variant="ghost" onClick={skip}>I can&apos;t speak right now</Button>
      </div>}

      <div aria-live="polite" className="space-y-2">
        {recording && echoing && <p className="font-semibold">Your turn. Say it now, then press Stop recording.</p>}
        <VoiceNotice outcome={noVoice} />
        {state.step === "error" && <p className="text-brick">{state.message}</p>}
        {state.step === "scored" && (
          <>
            <p>
              <strong>{state.assessment.score} of 100</strong>{" "}
              {state.assessment.basis === "pronunciation" ? "for pronunciation." : "of your words were understood. This service can't score pronunciation."}
            </p>
            <p lang="pt-PT" className="flex flex-wrap gap-x-2 text-xl">
              {state.assessment.words.map((word, i) => (
                <span key={i} className={word.ok ? "" : "text-brick underline decoration-wavy underline-offset-4"}>
                  {word.word}
                  {!word.ok && <span className="sr-only"> (needs work)</span>}
                </span>
              ))}
            </p>
          </>
        )}
        {state.step === "heard" && (
          <>
            <p>Heard: <span lang="pt-PT">“{state.transcript}”</span></p>
            {state.missing.length > 0 && <p className="text-brick">Not heard: <span lang="pt-PT">{state.missing.join(", ")}</span></p>}
          </>
        )}
        {state.step === "self_check" && !finished && (
          <div className="space-y-3">
            <p>No scoring service is connected, so listen back and judge for yourself. This round won&apos;t count toward your accuracy.</p>
            <audio controls src={state.playbackUrl} className="w-full max-w-sm" />
            <Button onClick={() => onResult({ passed: null, selfRated: true })}>Done comparing</Button>
          </div>
        )}
      </div>
    </div>
  );
}
