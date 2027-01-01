"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CascadingCafe } from "@/components/games/CascadingCafe";
import { MissionGame } from "@/components/games/MissionGame";
import { ScoreRow, SkillScoreList, VerdictLine } from "@/components/SkillScores";
import { WritingView } from "@/components/study/WritingView";
import { TutorChat } from "@/components/TutorChat";
import { buttonVariants } from "@/components/ui/button";
import { stopSpeaking } from "@/lib/audio/client/speaker";
import { factsForRegion } from "@/lib/content/facts";
import { findLesson } from "@/lib/content/lessons";
import { findStory } from "@/lib/content/stories";
import { findWriting } from "@/lib/content/writing";
import type { Region } from "@/lib/domain";
import { findItem } from "@/lib/content/missions";
import type { CompletedRound, MissionItem } from "@/lib/game/types";
import { blockLabel } from "@/lib/session/labels";
import type { Block } from "@/lib/session/rotation";
import { exitCheckIds, judgeSession } from "@/lib/standards";
import { Board } from "./Board";
import { BreakView, FactView, LessonView, ReviewView, StoryView } from "./blocks";

interface Props {
  /** Fixed when the page loads. Finishing a game must not rebuild the plan under the learner. */
  plan: { seed: number; step: number; blocks: Block[]; reviewItems: MissionItem[]; tutorAvailable: boolean };
  region: Region;
  scaffolding: number;
  weakItemIds: string[];
}

export function SessionRunner({ plan: initialPlan, region, scaffolding: initialScaffolding, weakItemIds: initialWeak }: Props) {
  const [plan] = useState(initialPlan);
  const [scaffolding] = useState(initialScaffolding);
  const [weakItemIds] = useState(initialWeak);
  const [index, setIndex] = useState(0);
  const [rounds, setRounds] = useState<CompletedRound[]>([]);
  const [earlier, setEarlier] = useState<boolean[]>([]);
  const [today, setToday] = useState<boolean[]>([]);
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
    const { skills, recall, verdict } = judgeSession({ rounds, earlier, today });
    return (
      <section className="space-y-5">
        <h1>That&apos;s enough for today</h1>
        <VerdictLine what="session" verdict={verdict} />
        <SkillScoreList skills={skills}>
          <ScoreRow label="Words from earlier days" score={recall.earlier} empty="None were due" />
          <ScoreRow label="Today's words, from memory" score={recall.today} empty="Not measured this time" />
        </SkillScoreList>
        <p className="max-w-prose">Short daily sessions beat one long one. Anything you missed will come back when it&apos;s due.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/" className={buttonVariants({ size: "lg" })}>Back to today</Link>
          <Link href="/progress" className={buttonVariants({ size: "lg", variant: "outline" })}>See your progress</Link>
        </div>
      </section>
    );
  }

  const exitItems = exitCheckIds(rounds).map(findItem).filter((item): item is MissionItem => Boolean(item));
  const upcoming = plan.blocks[index + 1];
  const doneLabel = upcoming ? `Next: ${blockLabel(upcoming)}` : "Finish session";
  const game = { region, scaffolding, weakItemIds, seed: plan.seed + index, doneLabel, onDone: (played: CompletedRound[]) => { setRounds((all) => [...all, ...played]); next(); } };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_15rem]">
      <div ref={top} tabIndex={-1} className="outline-none" key={index}>
        <h1 className="sr-only">Session: {blockLabel(block)}</h1>
        {block.kind === "review" && <ReviewView source="earlier" items={plan.reviewItems} onDone={(remembered) => { setEarlier(remembered); next(); }} />}
        {block.kind === "check" && <ReviewView source="today" items={exitItems} onDone={(remembered) => { setToday(remembered); next(); }} />}
        {block.kind === "lesson" && <LessonView lesson={findLesson(block.id)!} seed={plan.step + index} onDone={next} />}
        {block.kind === "story" && <StoryView story={findStory(block.id)!} onDone={next} />}
        {block.kind === "writing" && <WritingView task={findWriting(block.id)!} tutorAvailable={plan.tutorAvailable} onDone={next} />}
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
