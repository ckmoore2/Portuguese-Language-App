"use client";

import { Volume2, Turtle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { speak, type SpeakOutcome } from "@/lib/audio/client/speaker";
import { cn } from "@/lib/utils";

export function VoiceNotice({ outcome }: { outcome: SpeakOutcome | null }) {
  if (outcome === "failed") return <p role="alert" className="text-sm text-brick">The audio didn&apos;t load. Try again.</p>;
  if (outcome !== "no_voice") return null;
  return (
    <p role="alert" className="max-w-prose text-sm">
      This device has no voice from Portugal, and a Brazilian one would teach the wrong sounds. On a Mac, add one under
      System Settings, Accessibility, by managing the system voices and choosing Portuguese (Portugal). Then restart your browser.
    </p>
  );
}

interface Props {
  text: string;
  /** Spoken name for screen readers, when the text itself would give away the answer. */
  label?: string;
  onPlay?: () => void;
  onOutcome?: (outcome: SpeakOutcome) => void;
  slow?: boolean;
  tone?: "light" | "dark";
}

export function SpeakButton({ text, label, onPlay, onOutcome, slow = false, tone = "light" }: Props) {
  const [outcome, setOutcome] = useState<SpeakOutcome | null>(null);
  const play = async (rate: "normal" | "slow") => {
    onPlay?.();
    const next = await speak(text, rate);
    setOutcome(next);
    onOutcome?.(next);
  };
  const style = cn(
    "inline-flex size-11 shrink-0 items-center justify-center rounded-full",
    tone === "dark" ? "bg-white text-kiosk hover:bg-sun" : "bg-tile text-white hover:bg-foreground",
  );
  return (
    <span className={cn("inline-flex items-center gap-2", onOutcome ? "shrink-0" : "flex-wrap")}>
      <button type="button" className={style} onClick={() => play("normal")} aria-label={label ?? `Hear “${text}”`}>
        <Volume2 size={20} aria-hidden />
      </button>
      {slow && (
        <button type="button" className={style} onClick={() => play("slow")} aria-label={`${label ?? `Hear “${text}”`}, slowly`}>
          <Turtle size={20} aria-hidden />
        </button>
      )}
      {!onOutcome && <VoiceNotice outcome={outcome} />}
    </span>
  );
}

/** Play buttons beside a line of text. Problems show underneath, so they never squeeze the text. */
export function SpeakLine({ text, slow, children }: Pick<Props, "text" | "slow"> & { children: ReactNode }) {
  const [outcome, setOutcome] = useState<SpeakOutcome | null>(null);
  return (
    <div className="space-y-2">
      <div className="flex items-start gap-3">
        <SpeakButton text={text} slow={slow} onOutcome={setOutcome} />
        <div className="min-w-0 pt-1.5">{children}</div>
      </div>
      <VoiceNotice outcome={outcome} />
    </div>
  );
}
