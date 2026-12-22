"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CascadingCafe } from "@/components/games/CascadingCafe";
import { MissionGame } from "@/components/games/MissionGame";
import { TutorChat } from "@/components/TutorChat";
import { buttonVariants } from "@/components/ui/button";
import { stopSpeaking } from "@/lib/audio/client/speaker";
import { factsForRegion } from "@/lib/content/facts";
import { LESSONS } from "@/lib/content/lessons";
import { STORIES } from "@/lib/content/stories";
import type { Region } from "@/lib/domain";
import type { MissionItem } from "@/lib/game/types";
import { blockLabel } from "@/lib/session/labels";
import type { Block } from "@/lib/session/rotation";
import { Board } from "./Board";
import { BreakView, FactView, LessonView, ReviewView, StoryView } from "./blocks";

interface Props {
  /** Fixed when the page loads. Finishing a game must not rebuild the plan under the learner. */
  plan: { step: number; blocks: Block[]; reviewItems: MissionItem[] };
  region: Region;
  scaffolding: number;
  weakItemIds: string[];
}

export function SessionRunner({ plan: initialPlan, region, scaffolding: initialScaffolding, weakItemIds: initialWeak }: Props) {
  const [plan] = useState(initialPlan);
  const [scaffolding] = useState(initialScaffolding);
  const [weakItemIds] = useState(initialWeak);
  const [index, setIndex] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const block = plan.blocks[index];

  useEffect(() => {
    if (index === 0) return;
    top.current?.focus();
    window.scrollTo({ top: 0 });
  }, [index]);

  useEffect(() => stopSpeaking, []);

  const next = () => {
    stopSpeaking();
    setIndex((i) => i + 1);
  };

  if (!block) {
    return (
      <section className="space-y-5">
        <h1>That&apos;s enough for today</h1>
        <p className="max-w-prose">Short daily sessions beat one long one. Anything you missed will come back when it&apos;s due.</p>
        <Link href="/" className={buttonVariants({ size: "lg" })}>Back to today</Link>
      </section>
    );
  }

  const upcoming = plan.blocks[index + 1];
  const doneLabel = upcoming ? `Next: ${blockLabel(upcoming)}` : "Finish session";
  const game = { region, scaffolding, weakItemIds, seed: plan.step * 101 + index, doneLabel, onDone: next };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_15rem]">
      <div ref={top} tabIndex={-1} className="outline-none" key={index}>
        <h1 className="sr-only">Session: {blockLabel(block)}</h1>
        {block.kind === "review" && <ReviewView items={plan.reviewItems} onDone={next} />}
        {block.kind === "lesson" && <LessonView lesson={LESSONS[block.index % LESSONS.length]} onDone={next} />}
        {block.kind === "story" && <StoryView story={STORIES[block.index % STORIES.length]} onDone={next} />}
        {block.kind === "fact" && <FactView fact={factAt(region, block.index)} onDone={next} />}
        {block.kind === "break" && <BreakView minutes={block.minutes} seed={plan.step} onDone={next} />}
        {block.kind === "tutor" && <TutorChat mode={block.mode} mission={block.mission} region={region} doneLabel={doneLabel} onDone={next} />}
        {block.kind === "game" && (block.mission === "cascading_cafe" ? <CascadingCafe {...game} /> : <MissionGame {...game} missionType={block.mission} />)}
      </div>
      <aside aria-label="Session plan" className="hidden lg:block"><Board blocks={plan.blocks} current={index} /></aside>
    </div>
  );
}

function factAt(region: Region, index: number) {
  const facts = factsForRegion(region);
  return facts[index % facts.length];
}
