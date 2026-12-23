"use client";

import { useState } from "react";
import { completeStudy } from "@/app/actions";
import { SpeakLine } from "@/components/audio/SpeakButton";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { WritingStep } from "@/lib/ai/prompts/writing";
import { MAX_WRITING_CHARS, type WritingTask } from "@/lib/content/writing";
import type { Clues, Correction } from "@/lib/study/feedback";
import { checkWriting, type WritingCheck } from "@/lib/study/writing";

/** Write, get clues, fix it, then compare with an example. The text stays in the browser unless the learner asks the tutor. */
export function WritingView({ task, tutorAvailable, onDone }: { task: WritingTask; tutorAvailable: boolean; onDone: () => void }) {
  const [text, setText] = useState("");
  const [check, setCheck] = useState<WritingCheck | null>(null);
  const [checks, setChecks] = useState(0);
  const [showModel, setShowModel] = useState(false);
  const [finishing, setFinishing] = useState<"no" | "saving" | "failed">("no");
  const complete = check !== null && check.enoughWords && check.slips.length === 0 && check.points.every((point) => point.found);

  async function finish() {
    if (!check) return onDone(); // nothing was written, so there's nothing to count
    setFinishing("saving");
    try {
      await completeStudy({ kind: "writing", itemId: task.id, firstTry: null });
      onDone();
    } catch {
      setFinishing("failed");
    }
  }

  return (
    <section className="space-y-6">
      <header className="space-y-3">
        <h2>{task.title}</h2>
        <p className="max-w-prose">{task.situation}</p>
      </header>
      <div className="space-y-2">
        <h3>Your message should</h3>
        <ul className="max-w-prose list-disc space-y-1 pl-5">{task.points.map((point) => <li key={point.ask}>{point.ask}</li>)}</ul>
      </div>
      <form className="max-w-prose space-y-4" onSubmit={(event) => { event.preventDefault(); if (!text.trim()) return; setCheck(checkWriting(task, text)); setChecks(checks + 1); }}>
        <div className="space-y-2">
          <Label htmlFor="message">Your message in Portuguese</Label>
          <Textarea id="message" lang="pt-PT" rows={5} maxLength={MAX_WRITING_CHARS} spellCheck={false} autoCapitalize="sentences" className="bg-card text-lg md:text-lg" value={text} onChange={(event) => setText(event.target.value)} />
          <p className="text-sm text-muted-foreground">Aim for at least {task.minWords} words. We don&apos;t save what you write.</p>
        </div>
        <Button type="submit" size="lg" disabled={!text.trim()}>{checks === 0 ? "Check my message" : "Check again"}</Button>
      </form>

      <div aria-live="polite">
        {check && (
          <div className="max-w-prose space-y-3 border-l-4 border-sun bg-card p-5">
            <p className="font-semibold">{complete ? "Every part is there." : "Have another look at these, then check again."}</p>
            <ul className="space-y-2">
              {check.points.map((point) => <li key={point.ask}><strong>{point.ask}:</strong> {point.found ? "found it." : `not found. ${point.hint}`}</li>)}
              {!check.enoughWords && <li><strong>Length:</strong> {check.words} {check.words === 1 ? "word" : "words"} so far. Add a sentence.</li>}
              {check.slips.map((slip) => <li key={slip.found}><strong lang="pt-PT">{slip.found}</strong> is used in Brazil. In Portugal: {slip.suggestion}.</li>)}
            </ul>
            <p className="text-sm">This check only looks for typical wording. It can miss a good sentence, and it doesn&apos;t check your grammar.</p>
          </div>
        )}
      </div>

      {check && tutorAvailable && <TutorFeedback task={task} text={text} />}

      {check && (complete || checks > 1) && !showModel && <Button variant="outline" size="lg" onClick={() => setShowModel(true)}>Show an example</Button>}
      {showModel && (
        <div className="space-y-3">
          <h3>One way to write it</h3>
          <ul className="space-y-4">{task.model.map((line) => <li key={line.pt}><SpeakLine text={line.pt} slow><p lang="pt-PT" className="text-xl font-semibold">{line.pt}</p><p>{line.en}</p></SpeakLine></li>)}</ul>
          <p className="max-w-prose">Compare it with yours. Different words can be just as right.</p>
        </div>
      )}
      {finishing === "failed" && <p role="alert" className="flex flex-wrap items-center gap-3 text-brick">This wasn&apos;t saved as done.<Button variant="ghost" onClick={onDone}>Continue anyway</Button></p>}
      <Button size="lg" variant={check ? "default" : "outline"} disabled={finishing === "saving"} onClick={finish}>{check ? "Continue" : "Skip for now"}</Button>
    </section>
  );
}

type Reply = { text: string } & ({ step: "clues"; clues: Clues } | { step: "correction"; correction: Correction });

/** Clues first. The corrected version is offered only after the learner has changed something, or there was nothing to change. */
function TutorFeedback({ task, text }: { task: WritingTask; text: string }) {
  const [reply, setReply] = useState<Reply | null>(null);
  const [clued, setClued] = useState<{ text: string; count: number } | null>(null);
  const [status, setStatus] = useState<"idle" | "waiting" | "failed">("idle");
  const mayCorrect = clued !== null && (clued.count === 0 || clued.text.trim() !== text.trim());

  async function ask(step: WritingStep) {
    setStatus("waiting");
    try {
      const response = await fetch("/api/writing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ taskId: task.id, step, text }) });
      if (!response.ok) throw new Error(String(response.status));
      const body: unknown = await response.json();
      if (step === "clues") {
        const clues = body as Clues;
        setReply({ step, text, clues });
        setClued({ text, count: clues.clues.length });
      } else setReply({ step, text, correction: body as Correction });
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="max-w-prose space-y-4">
      <h3>Ask the AI tutor</h3>
      <p>It gives clues first, so you can fix the message yourself. It can be wrong. Your text goes to the AI company, so leave out health, money and ID details.</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" size="lg" disabled={status === "waiting" || !text.trim()} onClick={() => ask("clues")}>{status === "waiting" ? "Reading…" : "Get clues"}</Button>
        {clued && <Button variant="outline" size="lg" disabled={!mayCorrect || status === "waiting" || !text.trim()} onClick={() => ask("correction")}>Show a corrected version</Button>}
      </div>
      {clued && !mayCorrect && <p className="text-sm text-muted-foreground">Change your message first. Then you can see a corrected version.</p>}
      {status === "failed" && <p role="alert" className="text-brick">The feedback didn&apos;t come through. Try again.</p>}
      <div aria-live="polite">
        {reply?.step === "clues" && (
          <div className="space-y-2 border-l-4 border-tile bg-card p-5">
            <p>{reply.clues.good}</p>
            {!reply.clues.understood && <p>A reader might not follow this yet.</p>}
            {reply.clues.clues.length === 0 ? <p>{reply.clues.understood ? "Nothing to fix." : "No clues this time. Compare your message with the example, or ask again."}</p> : <ul className="space-y-2">{reply.clues.clues.map((clue) => <li key={clue.quote + clue.clue}>{clue.quote && <><strong lang="pt-PT">{clue.quote}</strong>: </>}{clue.clue}</li>)}</ul>}
          </div>
        )}
        {reply?.step === "correction" && (
          <div className="space-y-3 border-l-4 border-tile bg-card p-5">
            <SpeakLine text={reply.correction.corrected}><p lang="pt-PT" className="text-lg font-semibold whitespace-pre-wrap">{reply.correction.corrected}</p></SpeakLine>
            <ul className="space-y-2">{reply.correction.changes.map((change) => <li key={change.change}><strong lang="pt-PT">{change.change}</strong>: {change.why}</li>)}</ul>
            {reply.correction.slips.length > 0 && <p className="text-sm text-brick">Check this one. It may contain Brazilian usage: {reply.correction.slips.map((slip) => `${slip.found} (Portugal: ${slip.suggestion})`).join("; ")}.</p>}
          </div>
        )}
      </div>
    </div>
  );
}
