"use client";

import { useEffect, useRef, useState } from "react";
import { completeLesson } from "@/app/actions";
import { SpeakLine } from "@/components/audio/SpeakButton";
import { percent } from "@/components/SkillScores";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Exercise, Lesson } from "@/lib/content/lessons";
import { firstLetters } from "@/lib/language/ptpt";
import { STANDARD } from "@/lib/standards";
import { choicesFor, matchesSentence, tilesFor } from "@/lib/study/practice";
import { cn } from "@/lib/utils";

type Score = 0 | 0.5 | 1;

const INSTRUCTIONS: Record<Exercise["kind"], string> = {
  choose: "Choose the word that fits.",
  build: "Put the words in order. You may not need them all.",
  type: "Write this in Portuguese.",
};
const FEEDBACK: Record<`${Score}`, string> = { 1: "That's right.", 0.5: "Right on the second try.", 0: "Here's the answer." };

/** Uses the lesson's pattern right after it's explained. The clue comes after a miss, the answer after a second one. */
export function PracticeView({ lesson, seed, onDone }: { lesson: Lesson; seed: number; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<Score[]>([]);
  const exercise = lesson.practice[index];
  if (!exercise) return <PracticeResult lesson={lesson} scores={scores} onDone={onDone} />;
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <h2>Practice: {lesson.title}</h2>
        <p>{INSTRUCTIONS[exercise.kind]} {index + 1} of {lesson.practice.length}.</p>
      </header>
      <ExerciseView key={index} exercise={exercise} seed={seed * 13 + index} onDone={(score) => { setScores([...scores, score]); setIndex(index + 1); }} />
    </section>
  );
}

function ExerciseView({ exercise, seed, onDone }: { exercise: Exercise; seed: number; onDone: (score: Score) => void }) {
  const [missed, setMissed] = useState<string[]>([]);
  const [score, setScore] = useState<Score | null>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const prompt = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (exercise.kind !== "type") prompt.current?.focus(); // typing starts in its own field
  }, [exercise.kind]);
  useEffect(() => {
    if (score !== null) nextButton.current?.focus();
  }, [score]);

  function answer(right: boolean, given: string) {
    if (right) setScore(missed.length ? 0.5 : 1);
    else if (missed.includes(given.trim())) return; // a double press isn't a second try
    else if (missed.length) setScore(0);
    else setMissed([given.trim()]);
  }
  const sentence = exercise.kind === "choose" ? exercise.prompt.replace("___", exercise.answer) : exercise.pt;
  const controls = { seed, missed, answer, giveUp: () => setScore(0) };

  return (
    <div className="space-y-5">
      <p ref={prompt} tabIndex={-1} className="font-board text-4xl leading-tight font-semibold outline-none">{exercise.en}</p>
      {score === null && (
        <>
          {exercise.kind === "choose" && <Choose exercise={exercise} {...controls} />}
          {exercise.kind === "build" && <Build exercise={exercise} {...controls} />}
          {exercise.kind === "type" && <Type exercise={exercise} {...controls} />}
        </>
      )}
      <div aria-live="polite">
        {score === null && missed.length > 0 && <p className="max-w-prose font-semibold">Not quite. {exercise.rule}</p>}
        {score !== null && (
          <div className="space-y-3 border-l-4 border-sun bg-card p-5">
            <p className="font-semibold">{FEEDBACK[score]}</p>
            <SpeakLine text={sentence} slow><p lang="pt-PT" className="text-xl font-semibold">{sentence}</p></SpeakLine>
            <p className="max-w-prose">{exercise.rule}</p>
            <Button ref={nextButton} size="lg" onClick={() => onDone(score)}>Next</Button>
          </div>
        )}
      </div>
    </div>
  );
}

interface Controls<Kind extends Exercise["kind"]> {
  exercise: Extract<Exercise, { kind: Kind }>;
  seed: number;
  missed: string[];
  answer: (right: boolean, given: string) => void;
  giveUp: () => void;
}

function Choose({ exercise, seed, missed, answer }: Controls<"choose">) {
  const [before, after] = exercise.prompt.split("___");
  return (
    <div className="space-y-4">
      <p lang="pt-PT" className="text-2xl">{before}<span aria-label="missing word" className="inline-block min-w-20 border-b-2 border-foreground" />{after}</p>
      <div className="flex flex-wrap gap-3">
        {choicesFor(exercise, seed).map((choice) => (
          <button key={choice} type="button" lang="pt-PT" disabled={missed.includes(choice)} onClick={() => answer(choice === exercise.answer, choice)}
            className={cn("min-h-11 border-2 bg-card px-4 py-2.5 text-lg", missed.includes(choice) ? "border-brick line-through opacity-70" : "hover:border-tile")}>
            {choice}
          </button>
        ))}
      </div>
    </div>
  );
}

function Build({ exercise, seed, answer, giveUp }: Controls<"build">) {
  const [tiles] = useState(() => tilesFor(exercise, seed));
  const [used, setUsed] = useState<number[]>([]);
  const bank = useRef<Array<HTMLButtonElement | null>>([]);
  const attempt = used.map((i) => tiles[i]).join(" ");
  const tile = "min-h-11 border-2 bg-card px-3 py-2 text-lg hover:border-tile";
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Your sentence" className="flex min-h-16 flex-wrap items-center gap-2 border-b-2 border-foreground py-2">
        {used.length === 0 && <span className="text-muted-foreground">Tap the words below</span>}
        {used.map((i) => <button key={i} type="button" lang="pt-PT" aria-label={`Take back ${tiles[i]}`} className={tile} onClick={() => { setUsed(used.filter((other) => other !== i)); bank.current[i]?.focus(); }}>{tiles[i]}</button>)}
      </div>
      <div role="group" aria-label="Words to use" className="flex flex-wrap gap-2">
        {/* Used words stay in place, dimmed, so keyboard focus isn't lost and nothing jumps. */}
        {tiles.map((word, i) => {
          const taken = used.includes(i);
          return (
            <button key={i} ref={(node) => { bank.current[i] = node; }} type="button" lang="pt-PT" aria-disabled={taken}
              className={cn(tile, taken && "opacity-35 hover:border-border")} onClick={() => { if (!taken) setUsed([...used, i]); }}>
              {word}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-3">
        <Button size="lg" disabled={used.length === 0} onClick={() => answer(matchesSentence(attempt, exercise), attempt)}>Check</Button>
        <Button size="lg" variant="outline" onClick={giveUp}>Show me</Button>
      </div>
    </div>
  );
}

function Type({ exercise, missed, answer, giveUp }: Controls<"type">) {
  const [text, setText] = useState("");
  return (
    <form className="max-w-md space-y-4" onSubmit={(event) => { event.preventDefault(); if (text.trim()) answer(matchesSentence(text, exercise), text); }}>
      <div className="space-y-2">
        <Label htmlFor="practice-answer">In Portuguese</Label>
        <Input id="practice-answer" lang="pt-PT" autoFocus autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={120}
          className="h-12 bg-card text-lg md:text-lg" value={text} onChange={(event) => setText(event.target.value)} />
        <p className="text-sm text-muted-foreground">Accents are optional here. You&apos;ll see the correct spelling.</p>
      </div>
      {missed.length > 0 && <p>It starts like this: <strong lang="pt-PT">{firstLetters(exercise.pt)}</strong></p>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={!text.trim()}>Check</Button>
        <Button type="button" size="lg" variant="outline" onClick={giveUp}>Show me</Button>
      </div>
    </form>
  );
}

function PracticeResult({ lesson, scores, onDone }: { lesson: Lesson; scores: Score[]; onDone: () => void }) {
  const [state, setState] = useState<"saving" | "saved" | "failed">("saving");
  const started = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const score = scores.reduce<number>((sum, value) => sum + value, 0) / scores.length;

  async function save() {
    setState("saving");
    try {
      await completeLesson({ lessonId: lesson.id, scores });
      setState("saved");
    } catch {
      setState("failed");
    }
  }
  useEffect(() => {
    if (started.current) return; // React runs effects twice in development; save once
    started.current = true;
    heading.current?.focus();
    void save();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section className="space-y-5">
      <h2 ref={heading} tabIndex={-1} className="outline-none">Practice finished</h2>
      <p className="max-w-prose">You got {percent(score)}. {score >= STANDARD ? "That meets the standard for this pattern." : `The standard is ${percent(STANDARD)}, and you can practice this again any time under Lessons.`}</p>
      {state === "failed" && <p role="alert" className="flex flex-wrap items-center gap-3 text-brick">Your result wasn&apos;t saved.<Button variant="outline" onClick={save}>Save again</Button></p>}
      <Button size="lg" disabled={state === "saving"} onClick={onDone}>Continue</Button>
    </section>
  );
}
