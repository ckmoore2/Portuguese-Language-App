"use client";

import { useEffect, useState } from "react";
import { completeReview, recordLookups } from "@/app/actions";
import { SpeakButton, SpeakLine } from "@/components/audio/SpeakButton";
import { SpeakingPad } from "@/components/audio/SpeakingPad";
import { Button } from "@/components/ui/button";
import { FACTS_CHECKED_ON, type Fact } from "@/lib/content/facts";
import type { Lesson } from "@/lib/content/lessons";
import type { MissionItem } from "@/lib/game/types";
import type { Story } from "@/lib/content/stories";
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

export function LessonView({ lesson, onDone }: StepProps & { lesson: Lesson }) {
  const [shadowed, setShadowed] = useState(false);
  const model = lesson.examples[0];
  return (
    <section className="space-y-8">
      <header className="space-y-4">
        <h2>{lesson.title}</h2>
        <p lang="pt-PT" className="bg-kiosk px-5 py-4 font-board text-4xl font-semibold text-white">{lesson.pattern}</p>
        <p className="max-w-prose">{lesson.explanation}</p>
      </header>
      <ul className="space-y-4">{lesson.examples.map((e) => <Line key={e.pt} {...e} />)}</ul>
      <div className="space-y-3">
        <h3>{lesson.sound.title}</h3>
        <p className="max-w-prose">{lesson.sound.tip}</p>
        <ul className="space-y-4">{lesson.sound.words.map((w) => <Line key={w.pt} {...w} />)}</ul>
      </div>
      <div className="space-y-3 border-l-4 border-sun bg-card p-5">
        <h3>Shadow it</h3>
        <p className="max-w-prose">Play the line, then say it right behind the speaker. Copy the rhythm before the individual sounds.</p>
        <ul><Line {...model} /></ul>
        <SpeakingPad reference={model.pt} finished={shadowed} onResult={({ passed }) => { if (passed !== false) setShadowed(true); }} />
        {shadowed && <p>Good. Listen for this pattern as you go.</p>}
      </div>
      <Button size="lg" onClick={onDone}>Continue</Button>
    </section>
  );
}

const WORD = /(\p{L}+(?:-\p{L}+)*)/u;

export function StoryView({ story, onDone }: StepProps & { story: Story }) {
  const [open, setOpen] = useState<{ word: string; meaning: string } | null>(null);
  const [looked, setLooked] = useState<string[]>([]);
  const [showEnglish, setShowEnglish] = useState(false);
  const [answer, setAnswer] = useState<number | null>(null);
  const correct = answer === story.question.answer;

  function finish() {
    if (looked.length) void recordLookups(looked).catch(() => undefined); // losing a lookup is harmless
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
          <button key={option} type="button" disabled={correct} aria-pressed={answer === i} onClick={() => setAnswer(i)}
            className={cn("block w-full max-w-prose border-2 bg-card px-4 py-3 text-left hover:border-tile", answer === i && (correct ? "border-kiosk bg-secondary" : "border-brick"))}>
            {option}
          </button>
        ))}
        <p aria-live="polite">{answer !== null && (correct ? "That's right." : "Not that one. Check the story again.")}</p>
      </fieldset>
      <Button size="lg" disabled={!correct} onClick={finish}>Continue</Button>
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
      <p className="max-w-prose">{REST_IDEAS[seed % REST_IDEAS.length]} Rest gives new words time to settle.</p>
      <p role="timer" aria-label={`${clock} left`} className="font-board text-8xl font-semibold tabular-nums">{clock}</p>
      <Button size="lg" variant={left === 0 ? "default" : "outline"} onClick={onDone}>{left === 0 ? "Start the next part" : "I'm ready now"}</Button>
    </section>
  );
}

export function ReviewView({ items, onDone }: StepProps & { items: MissionItem[] }) {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(false);
  const [results, setResults] = useState<Array<{ itemId: string; remembered: boolean }>>([]);
  const [failed, setFailed] = useState(false);
  const item = items[index];

  async function save(all: typeof results) {
    setFailed(false);
    try {
      await completeReview(all);
      onDone();
    } catch {
      setFailed(true);
    }
  }
  function grade(remembered: boolean) {
    const all = [...results, { itemId: item.id, remembered }];
    setResults(all);
    setShown(false);
    setIndex(index + 1);
    if (index + 1 === items.length) void save(all);
  }

  if (!item) {
    return failed ? (
      <section className="space-y-4">
        <h2>Your review wasn&apos;t saved</h2>
        <div className="flex gap-3"><Button onClick={() => save(results)}>Save again</Button><Button variant="ghost" onClick={onDone}>Continue without saving</Button></div>
      </section>
    ) : <p>Saving…</p>;
  }
  return (
    <section className="space-y-6">
      <header className="space-y-2"><h2>Quick recall</h2><p>Say it in Portuguese before you look. {index + 1} of {items.length}.</p></header>
      <p className="font-board text-4xl font-semibold">{item.en}</p>
      {shown ? (
        <>
          <ul><Line pt={item.phrase} en={item.note ?? ""} /></ul>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" onClick={() => grade(true)}>I knew it</Button>
            <Button size="lg" variant="outline" onClick={() => grade(false)}>Not yet</Button>
          </div>
        </>
      ) : <Button size="lg" onClick={() => setShown(true)}>Show the Portuguese</Button>}
    </section>
  );
}
