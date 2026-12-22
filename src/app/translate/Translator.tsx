"use client";

import { ArrowLeftRight } from "lucide-react";
import { useRef, useState } from "react";
import { SpeakLine } from "@/components/audio/SpeakButton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Address, Direction } from "@/lib/ai/prompts/translate";
import type { Translation } from "@/lib/translate";

const MAX_CHARS = 1000; // the server enforces the same limit
const MAX_SPOKEN = 400;
const NAMES = { "en-pt": ["English", "Portuguese (Portugal)"], "pt-en": ["Portuguese", "English"] } as const;

type State = { step: "idle" | "working" } | { step: "done"; result: Translation; direction: Direction } | { step: "error"; message: string };

export function Translator() {
  const [text, setText] = useState("");
  const [direction, setDirection] = useState<Direction>("en-pt");
  const [address, setAddress] = useState<Address>("formal");
  const [state, setState] = useState<State>({ step: "idle" });
  const [copied, setCopied] = useState(false);
  const running = useRef<AbortController | null>(null);
  const [from, to] = NAMES[direction];

  function reset() {
    running.current?.abort();
    setState({ step: "idle" });
  }

  async function run() {
    running.current?.abort();
    const controller = (running.current = new AbortController());
    setCopied(false);
    setState({ step: "working" });
    try {
      const response = await fetch("/api/translate", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, direction, address }), signal: controller.signal,
      });
      const body = await response.json();
      if (controller.signal.aborted) return;
      setState(response.ok ? { step: "done", result: body as Translation, direction } : { step: "error", message: String(body.message) });
    } catch {
      if (!controller.signal.aborted) setState({ step: "error", message: "The translation didn't come through. Check your connection and try again." });
    }
  }

  async function copy(translation: string) {
    try { await navigator.clipboard.writeText(translation); setCopied(true); } catch { setCopied(false); }
  }

  return (
    <div className="grid items-start gap-8 md:grid-cols-2">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(); }}>
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-heading text-2xl font-semibold">{from} to {to}</p>
          <Button type="button" variant="outline" onClick={() => { reset(); setDirection(direction === "en-pt" ? "pt-en" : "en-pt"); }}><ArrowLeftRight aria-hidden />Switch</Button>
        </div>
        <label htmlFor="source" className="sr-only">Text in {from}</label>
        <Textarea id="source" lang={direction === "en-pt" ? "en" : "pt-PT"} rows={7} value={text} maxLength={MAX_CHARS} className="bg-card text-lg md:text-lg" onChange={(e) => { setText(e.target.value); if (state.step !== "idle") reset(); }} />
        <p className="text-muted-foreground">{text.length} of {MAX_CHARS} characters</p>
        {direction === "en-pt" && (
          <fieldset>
            <legend className="font-semibold">Who are you talking to?</legend>
            <div className="flex flex-wrap gap-x-6">
              {([["formal", "A stranger or an office"], ["informal", "A friend"]] as const).map(([value, label]) => (
                <label key={value} className="flex min-h-11 items-center gap-2">
                  <input type="radio" name="address" className="size-5 accent-kiosk" checked={address === value} onChange={() => { reset(); setAddress(value); }} />{label}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <Button type="submit" size="lg" disabled={!text.trim() || state.step === "working"}>{state.step === "working" ? "Translating…" : "Translate"}</Button>
      </form>
      <div aria-live="polite" className="min-w-0">
        {state.step === "error" && <p className="text-brick">{state.message}</p>}
        {state.step === "done" && (
          <section className="space-y-4 border-l-4 border-sun bg-card px-4 py-4" data-ai-generated="true">
            <h2>In {NAMES[state.direction][1]}</h2>
            {state.direction === "en-pt" && state.result.translation.length <= MAX_SPOKEN ? (
              <SpeakLine text={state.result.translation} slow><p lang="pt-PT" className="text-xl break-words whitespace-pre-wrap">{state.result.translation}</p></SpeakLine>
            ) : (
              <p lang={state.direction === "en-pt" ? "pt-PT" : "en"} className="text-xl break-words whitespace-pre-wrap">{state.result.translation}</p>
            )}
            {state.result.note && <p>{state.result.note}</p>}
            {state.result.slips.length > 0 && (
              <p className="text-brick">Check this one. It may contain Brazilian usage: {state.result.slips.map((s) => `${s.found} (Portugal: ${s.suggestion})`).join("; ")}.</p>
            )}
            <Button type="button" variant="outline" onClick={() => void copy(state.result.translation)}>{copied ? "Copied" : "Copy"}</Button>
            <p className="text-muted-foreground">Translated by AI. Check anything important with a person.</p>
          </section>
        )}
      </div>
    </div>
  );
}
