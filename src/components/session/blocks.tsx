"use client";

import { useEffect, useRef, useState } from "react";
import { completeReview, completeStudy, recordLookups } from "@/app/actions";
import { SpeakButton, SpeakLine } from "@/components/audio/SpeakButton";
import { SpeakingPad } from "@/components/audio/SpeakingPad";
import { PracticeView } from "@/components/study/PracticeView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { stopSpeaking } from "@/lib/audio/client/speaker";
import { FACTS_CHECKED_ON, type Fact } from "@/lib/content/facts";
import type { Lesson } from "@/lib/content/lessons";
import type { MissionItem } from "@/lib/game/types";
import type { Story } from "@/lib/content/stories";
import { acceptedPhrases } from "@/lib/content/missions";
import { checkTyped, firstLetters } from "@/lib/language/ptpt";
import { cn } from "@/lib/utils";

interface StepProps {
  onDone: () => void;
}

function Line({ pt, en }: { pt: string; en: string }) {
  return (
    <li>
      <SpeakLine text={pt} slow><p lang="pt-PT" className="text-xl font-semibold">{pt}</p><p>{en}</p></SpeakLine>
    </li>
  );
}

/** Explains the pattern, then has the learner use it. */
export function LessonView({ lesson, seed, onDone }: StepProps & { lesson: Lesson; seed: number }) {
  /** How many example lines they have repeated or skipped. */
  const [repeated, setRepeated] = useState(0);
  const [lineIndex, setLineIndex] = useState(0);
  const [practicing, setPracticing] = useState(false);
  if (practicing) return <PracticeView lesson={lesson} seed={seed} onDone={onDone} />;
  const model = lesson.examples[lineIndex];
  const lineDone = repeated > lineIndex;
  const moreLines = lineIndex < lesson.examples.length - 1;
  return (
    <section className="space-y-8">
      <header className="space-y-4">
        <h2>{lesson.title}</h2>
        <p lang="pt-PT" className="bg-kiosk px-5 py-4 font-board text-4xl font-semibold text-white">{lesson.pattern}</p>
        <p className="max-w-prose">{lesson.explanation}</p>
      </header>
      <ul className="space-y-4">{lesson.examples.map((e) => <Line key={e.pt} {...e} />)}</ul>
      {lesson.sound && (
        <div className="space-y-3">
          <h3>{lesson.sound.title}</h3>
          <p className="max-w-prose">{lesson.sound.tip}</p>
          <ul className="space-y-4">{lesson.sound.words.map((w) => <Line key={w.pt} {...w} />)}</ul>
        </div>
      )}
      <div className="space-y-3 border-l-4 border-sun bg-card p-5">
        <h3>Listen and repeat</h3>
        <p className="max-w-prose">You&apos;ll hear the line first. Then the microphone opens and it&apos;s your turn. Copy the rhythm before the individual sounds.</p>
        <p>Line {lineIndex + 1} of {lesson.examples.length}</p>
        <ul><Line key={model.pt} {...model} /></ul>
        <SpeakingPad key={lineIndex} reference={model.pt} model={model.pt} finished={lineDone} onResult={({ passed }) => { if (passed !== false) setRepeated(lineIndex + 1); }} />
        {lineDone && (moreLines
          ? <Button variant="outline" size="lg" onClick={() => setLineIndex(lineIndex + 1)}>Repeat the next line</Button>
          : <p>That was the last line. Listen for this pattern as you go.</p>)}
      </div>
      <Button size="lg" onClick={() => { stopSpeaking(); setPracticing(true); window.scrollTo({ top: 0 }); }}>Practice this pattern</Button>
    </section>
  );
}

const WORD = /(\p{L}+(?:-\p{L}+)*)/u;

export function StoryView({ story, onDone }: StepProps & { story: Story }) {
  const [open, setOpen] = useState<{ word: string; meaning: string } | null>(null);
  const [looked, setLooked] = useState<string[]>([]);
  const [showEnglish, setShowEnglish] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [firstAnswer, setFirstAnswer] = useState<number | null>(null);
  const correct = answer === story.question.answer;

  async function finish() {
    setLeaving(true);
    // Losing either of these is harmless: the story just comes round again.
    if (looked.length) void recordLookups(looked).catch(() => undefined);
    await completeStudy({ kind: "story", itemId: story.id, firstTry: firstAnswer === story.question.answer }).catch(() => undefined);
    onDone();
  }

  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <h2 lang="pt-PT">{story.title}</h2>
        <p className="max-w-prose">Listen once without stopping. Then read, and tap an underlined word if you&apos;re stuck.</p>
        <SpeakButton text={story.lines.map((l) => l.pt).join(" ")} label="Play the whole story" slow />
      </header>
      <ol className="space-y-4">
        {story.lines.map((line) => (
          <li key={line.pt}>
            <SpeakLine text={line.pt}>
              <p lang="pt-PT" className="text-xl">
                {line.pt.split(WORD).map((part, i) => {
                  const meaning = story.glosses[part.toLowerCase()];
                  if (!meaning) return part;
                  return (
                    <button key={i} type="button" className="underline decoration-dotted underline-offset-4" onClick={() => { setOpen({ word: part, meaning }); setLooked((w) => [...w, part.toLowerCase()]); }}>
                      {part}
                    </button>
                  );
                })}
              </p>
              {showEnglish && <p className="text-muted-foreground">{line.en}</p>}
            </SpeakLine>
          </li>
        ))}
      </ol>
      <p aria-live="polite" className="min-h-7">{open && <><strong lang="pt-PT">{open.word}</strong>: {open.meaning}</>}</p>
      <Button variant="outline" onClick={() => setShowEnglish(!showEnglish)}>{showEnglish ? "Hide English" : "Show English"}</Button>
      <fieldset className="space-y-3">
        <legend className="mb-3 font-semibold">{story.question.prompt}</legend>
        {story.question.options.map((option, i) => (
          <button key={option} type="button" disabled={correct} aria-pressed={answer === i} onClick={() => { setAnswer(i); setFirstAnswer((first) => first ?? i); }}
            className={cn("block w-full max-w-prose border-2 bg-card px-4 py-3 text-left hover:border-tile", answer === i && (correct ? "border-kiosk bg-secondary" : "border-brick"))}>
            {option}
          </button>
        ))}
        <p aria-live="polite">{answer !== null && (correct ? "That's right." : "Not that one. Check the story again.")}</p>
      </fieldset>
      <Button size="lg" disabled={!correct || leaving} onClick={finish}>Continue</Button>
    </section>
  );
}

export function FactView({ fact, onDone }: StepProps & { fact: Fact }) {
  return (
    <section className="space-y-6">
      <h2>{fact.title}</h2>
      <p className="max-w-prose text-xl">{fact.body}</p>
      <ul><Line {...fact.phrase} /></ul>
      <p className="text-sm">
        Source{fact.sources.length > 1 && "s"}, read {FACTS_CHECKED_ON}:{" "}
        {fact.sources.map((s, i) => <span key={s.url}>{i > 0 && "; "}<a className="underline" href={s.url} target="_blank" rel="noreferrer">{s.label}</a></span>)}.
        Rules change, so check before you act on this.
      </p>
      <Button size="lg" onClick={onDone}>Continue</Button>
    </section>
  );
}

const REST_IDEAS = ["Stand up and look at something far away.", "Get some water. Leave the phone here.", "Step outside if you can. No Portuguese required."];

export function BreakView({ minutes, seed, onDone }: StepProps & { minutes: number; seed: number }) {
  const [left, setLeft] = useState(minutes * 60);
  useEffect(() => {
    const end = Date.now() + minutes * 60_000; // clock time, so a sleeping tab doesn't stretch the break
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 500);
    return () => clearInterval(timer);
  }, [minutes]);
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <section className="space-y-6">
      <h2>Take a break</h2>
      <p className="max-w-prose">{REST_IDEAS[seed % REST_IDEAS.length]} Coming back to words after a gap is what helps them stick.</p>
      <p role="timer" aria-label={`${clock} left`} className="font-board text-8xl font-semibold tabular-nums">{clock}</p>
      <Button size="lg" variant={left === 0 ? "default" : "outline"} onClick={onDone}>{left === 0 ? "Start the next part" : "I'm ready now"}</Button>
    </section>
  );
}

const RECALL_TEXT = {
  earlier: { title: "Quick recall", intro: "These are due from earlier days." },
  today: { title: "Exit check", intro: "These are from today. They'll come back tomorrow, too." },
};
const RECALL_FEEDBACK = {
  right: "That's right.",
  article: "Right word. Check the little word in front of it.",
  hinted: "Right, with a hint. You'll see it again tomorrow.",
  wrong: "Here it is. You'll see it again tomorrow.",
};

/** Typed recall. Producing the word is harder than recognizing it. Whole sentences come in lesson practice and short messages. */
export function ReviewView({ items, source, onDone }: { items: MissionItem[]; source: keyof typeof RECALL_TEXT; onDone: (remembered: boolean[]) => void }) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [hinted, setHinted] = useState(false);
  const [outcome, setOutcome] = useState<keyof typeof RECALL_FEEDBACK | null>(null);
  const [results, setResults] = useState<Array<{ itemId: string; remembered: boolean }>>([]);
  const [failed, setFailed] = useState(false);
  const nextButton = useRef<HTMLButtonElement>(null);
  const item = items[index];
  const { title, intro } = RECALL_TEXT[source];

  useEffect(() => {
    if (outcome) nextButton.current?.focus();
  }, [outcome]);

  async function save(all: typeof results) {
    setFailed(false);
    try {
      await completeReview(all);
      onDone(all.map((result) => result.remembered));
    } catch {
      setFailed(true);
    }
  }
  function check(event: React.FormEvent) {
    event.preventDefault();
    const attempts = acceptedPhrases(item).map((phrase) => checkTyped(answer, phrase));
    const result = attempts.includes("right") ? "right" : attempts.includes("article") ? "article" : "wrong";
    if (result !== "wrong") setOutcome(hinted ? "hinted" : result);
    else if (hinted) setOutcome("wrong");
    else setHinted(true);
  }
  function next() {
    const all = [...results, { itemId: item.id, remembered: outcome === "right" || outcome === "article" }];
    setResults(all);
    setOutcome(null);
    setHinted(false);
    setAnswer("");
    setIndex(index + 1);
    if (index + 1 === items.length) void save(all);
  }

  if (!item) {
    return failed ? (
      <section className="space-y-4">
        <h2>Your review wasn&apos;t saved</h2>
        <div className="flex gap-3"><Button onClick={() => save(results)}>Save again</Button><Button variant="ghost" onClick={() => onDone(results.map((r) => r.remembered))}>Continue without saving</Button></div>
      </section>
    ) : <p>Saving…</p>;
  }
  return (
    <section className="space-y-6">
      <header className="space-y-2"><h2>{title}</h2><p>{intro} Say each one, then type it. {index + 1} of {items.length}.</p></header>
      <p className="font-board text-4xl font-semibold">{item.en}</p>
      {outcome ? (
        <div aria-live="polite" className="space-y-4">
          <p className="font-semibold">{RECALL_FEEDBACK[outcome]}</p>
          <ul><Line pt={item.phrase} en={item.note ?? ""} /></ul>
          <Button ref={nextButton} size="lg" onClick={next}>Next</Button>
        </div>
      ) : (
        <form key={item.id} onSubmit={check} className="max-w-md space-y-4">
          <div className="space-y-2">
            <Label htmlFor="recall">In Portuguese</Label>
            <Input id="recall" lang="pt-PT" autoFocus autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={80}
              className="h-12 bg-card text-lg md:text-lg" value={answer} onChange={(e) => setAnswer(e.target.value)} />
            <p className="text-sm text-muted-foreground">Accents are optional here. You&apos;ll see the correct spelling.</p>
          </div>
          <p aria-live="polite">{hinted && <>Not quite. It starts like this: <strong lang="pt-PT">{firstLetters(item.phrase)}</strong></>}</p>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" size="lg" disabled={!answer.trim()}>Check</Button>
            <Button type="button" size="lg" variant="outline" onClick={() => setOutcome("wrong")}>Show me</Button>
          </div>
        </form>
      )}
    </section>
  );
}
