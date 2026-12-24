"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { startRecording } from "@/lib/audio/client/recorder";
import { stopSpeaking } from "@/lib/audio/client/speaker";
import type { MatchView } from "@/lib/compete/present";

export interface VoiceResult {
  score?: number;
  transcript?: string;
  match?: MatchView | null;
}
interface Props {
  /** The match this recording is for. Leave it out for a pod check-in. */
  matchId?: string;
  maxSeconds?: number;
  onDone: (result: VoiceResult) => void;
}

/** Records one clip and has the server score it. The clip isn't kept anywhere. */
export function VoiceClip({ matchId, maxSeconds, onDone }: Props) {
  const [step, setStep] = useState<"idle" | "starting" | "recording" | "checking">("idle");
  const [error, setError] = useState("");
  const session = useRef<Awaited<ReturnType<typeof startRecording>> | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      window.clearTimeout(timer.current);
      session.current?.cancel();
    };
  }, []);

  async function start() {
    setError("");
    setStep("starting"); // the button is off while the browser asks for the microphone, so a second tap can't start another recording
    stopSpeaking();
    try {
      const started = await startRecording(() => void finish());
      if (!alive.current) return started.cancel();
      session.current = started;
      if (maxSeconds) timer.current = window.setTimeout(() => void finish(), maxSeconds * 1000);
      setStep("recording");
    } catch {
      if (!alive.current) return;
      setError("The microphone isn't available. Allow it in your browser's site settings, or in System Settings if you use the Mac app.");
      setStep("idle");
    }
  }

  async function finish() {
    const active = session.current;
    if (!active) return;
    session.current = null;
    window.clearTimeout(timer.current);
    setStep("checking");
    try {
      const { wav, playbackUrl } = await active.stop();
      URL.revokeObjectURL(playbackUrl);
      const form = new FormData();
      form.append("audio", new File([wav], "speech.wav", { type: "audio/wav" }));
      if (matchId) form.append("match", matchId);
      const response = await fetch("/api/compete/voice", { method: "POST", body: form });
      const body = (await response.json()) as VoiceResult & { message?: string };
      if (!alive.current) return;
      if (response.ok) onDone(body);
      else setError(body.message ?? "The recording couldn't be checked. Try again.");
    } catch {
      if (alive.current) setError("The recording couldn't be checked. Try again.");
    }
    if (alive.current) setStep("idle");
  }

  return (
    <div className="space-y-2">
      <Button size="lg" variant={step === "recording" ? "destructive" : "default"} disabled={step === "checking" || step === "starting"} onClick={() => void (step === "recording" ? finish() : start())}>
        {step === "recording" ? <Square aria-hidden /> : <Mic aria-hidden />}
        {step === "recording" ? "Stop recording" : step === "checking" ? "Checking…" : "Record"}
      </Button>
      <p role="alert" className="text-brick">{error}</p>
    </div>
  );
}
