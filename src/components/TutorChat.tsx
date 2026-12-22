"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useId, useRef, useState } from "react";
import { SpeakButton } from "@/components/audio/SpeakButton";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { TutorMode } from "@/lib/ai/prompts/tutor";
import { REGION_PROFILES } from "@/lib/content/regions";
import type { MissionType, Region } from "@/lib/domain";
import { findBrazilianForms, portugueseSpans } from "@/lib/language/ptpt";

interface Props {
  mode: TutorMode;
  mission: MissionType;
  /** 20 Questions only: which word to play. */
  round?: number;
  region: Region;
  doneLabel: string;
  onDone: () => void;
}

const textOf = (message: UIMessage) => message.parts.map((part) => (part.type === "text" ? part.text : "")).join("");

function TutorText({ text }: { text: string }) {
  const slips = portugueseSpans(text).flatMap(findBrazilianForms);
  return (
    <>
      <div className="whitespace-pre-wrap">
        {text.split(/(\*\*.+?\*\*)/gs).map((part, i) =>
          part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
            <span key={i} className="mx-0.5 inline-flex items-center gap-2 align-middle"><strong lang="pt-PT">{part.slice(2, -2)}</strong><SpeakButton text={part.slice(2, -2)} /></span>
          ) : <span key={i}>{part}</span>,
        )}
      </div>
      {slips.length > 0 && (
        <p className="mt-2 text-sm text-brick">
          Check this reply. It may contain Brazilian usage: {slips.map((s) => `${s.found} (Portugal: ${s.suggestion})`).join("; ")}.
        </p>
      )}
    </>
  );
}

export function TutorChat({ mode, mission, round = 0, region, doneLabel, onDone }: Props) {
  const inputId = useId(); // several chats can be on the page at once
  const [input, setInput] = useState("");
  const [ending, setEnding] = useState<"no" | "saving" | "failed">("no");
  const [transport] = useState(() => new DefaultChatTransport({ api: "/api/chat", body: { mode, mission, round } }));
  const { messages, sendMessage, status, error, regenerate, stop } = useChat({ transport });
  const bottom = useRef<HTMLDivElement>(null);
  const busy = status === "submitted" || status === "streaming";

  // The braces matter: newer browsers return a promise here, and React would take it for a cleanup function.
  useEffect(() => { void bottom.current?.scrollIntoView({ block: "nearest" }); }, [messages]);

  const intro =
    mode === "journal" ? "Write two or three sentences in Portuguese about your day. Mistakes are the point."
    : mode === "roleplay" ? `${REGION_PROFILES[region].settings[mission]} Say hello and see what happens.`
    : mode === "assistant" ? "Ask what to practice next, where something is, or what a phrase means."
    : mode === "questions" ? "I'm thinking of a Portuguese word from your missions. Ask yes-or-no questions in Portuguese to find it. You have 20. Press New word for another game."
    : "Ask anything about Portuguese or daily life in Portugal, or just start talking.";

  function send() {
    const text = input.trim();
    if (!text || busy) return;
    void sendMessage({ text });
    setInput("");
  }

  async function finish() {
    if (mode === "assistant" || mode === "questions") return onDone(); // nothing here worth remembering
    void stop();
    const transcript = messages.map((m) => ({ role: m.role === "user" ? "user" : "assistant", text: textOf(m).slice(0, 4000) })).filter((t) => t.text).slice(-60);
    if (transcript.length < 2) return onDone();
    setEnding("saving");
    try {
      const response = await fetch("/api/session/synthesize", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transcript }) });
      if (!response.ok) throw new Error(String(response.status));
      onDone();
    } catch {
      setEnding("failed");
    }
  }

  return (
    <section className="space-y-5">
      <h2>{mode === "journal" ? "Journal" : mode === "roleplay" ? "Role-play" : mode === "assistant" ? "App assistant" : mode === "questions" ? "20 Questions" : "Tutor"}</h2>
      <p className="max-w-prose">{intro}</p>
      <p className="max-w-prose border-l-4 border-tile bg-card px-4 py-2">You&apos;re talking with an AI, not a person. It can be wrong. Don&apos;t share health, money or ID details.</p>
      <ol className="space-y-4" aria-live="polite">
        {messages.map((message) => (
          <li key={message.id} className={message.role === "user" ? "ml-auto w-fit max-w-[85%] bg-kiosk px-4 py-3 text-white" : "max-w-prose border-l-4 border-sun bg-card px-4 py-3"}>
            <span className="sr-only">{message.role === "user" ? "You: " : "Tutor: "}</span>
            {message.role === "user" ? textOf(message) : <TutorText text={textOf(message)} />}
          </li>
        ))}
        {status === "submitted" && <li>Thinking…</li>}
      </ol>
      {error && <div role="alert" className="flex flex-wrap items-center gap-3 text-brick">The tutor couldn&apos;t reply.<Button variant="outline" onClick={() => void regenerate()}>Try again</Button></div>}
      <div ref={bottom} />
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <label htmlFor={inputId} className="sr-only">Your message</label>
        <Textarea id={inputId} value={input} maxLength={2000} rows={3} className="bg-card text-base md:text-base" onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
        <div className="flex flex-wrap items-center gap-3">
          <Button size="lg" type="submit" disabled={busy || !input.trim()}>Send</Button>
          <Button size="lg" type="button" variant="outline" disabled={ending === "saving"} onClick={finish}>{ending === "saving" ? "Saving notes…" : doneLabel}</Button>
        </div>
      </form>
      {ending === "failed" && <div role="alert" className="flex flex-wrap items-center gap-3">This conversation wasn&apos;t added to your notes.<Button variant="outline" onClick={onDone}>Continue anyway</Button></div>}
    </section>
  );
}
