"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { completeMission } from "@/app/actions";
import { SkillScoreList, VerdictLine } from "@/components/SkillScores";
import { SpeakButton, SpeakLine, VoiceNotice } from "@/components/audio/SpeakButton";
import { SpeakingPad, type SpeakingResult } from "@/components/audio/SpeakingPad";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { speak, stopSpeaking, type SpeakOutcome } from "@/lib/audio/client/speaker";
import { MISSION_IMAGES } from "@/lib/content/assets";
import { findItem, MISSIONS } from "@/lib/content/missions";
import { REGION_PROFILES } from "@/lib/content/regions";
import { dictionaryLinks } from "@/lib/content/sources";
import type { MissionType, Region } from "@/lib/domain";
import { buildRounds, isCorrectSelection, isOrder, isSpoken, scoreForMisses, type Round } from "@/lib/game/engine";
import type { ActivityKind, CompletedRound, MissionItem } from "@/lib/game/types";
import { judgeMission } from "@/lib/standards";
import { cn } from "@/lib/utils";
import { ItemArt } from "./ItemArt";

export interface MissionGameProps {
  missionType: MissionType;
  region: Region;
  scaffolding: number;
  weakItemIds: readonly string[];
  seed: number;
  doneLabel: string;
  onDone: (rounds: CompletedRound[]) => void;
}

const INSTRUCTIONS: Record<ActivityKind, string> = {
  say_item: "Say the highlighted item out loud.",
  read_select: "Find the picture that matches.",
  hear_select: "Listen, then pick the item you heard.",
  read_order: "Read this, then select everything in it.",
  hear_order: "Listen, then select everything you heard.",
  say_order: "Say this in Portuguese.",
};
const MISSES_BEFORE_ANSWER = 2;

interface RoundResult extends CompletedRound {
  score: 0 | 0.5 | 1 | null;
}

export function MissionGame(props: MissionGameProps) {
  const { missionType, region, scaffolding, weakItemIds, seed } = props;
  const mission = MISSIONS[missionType];
  const rounds = useMemo(
    () => buildRounds(mission, { region, scaffolding, weakItemIds, seed }),
    [mission, region, scaffolding, weakItemIds, seed],
  );
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [replayed, setReplayed] = useState<string[]>([]);
  const top = useRef<HTMLElement>(null);

  useEffect(() => {
    if (index === 0) return;
    // Each round replaces the last one, so start reading from its top again.
    top.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [index]);
  useEffect(() => stopSpeaking, []);

  if (index >= rounds.length) {
    return <div ref={(node) => { top.current = node; }} tabIndex={-1} className="outline-none"><Summary {...props} results={results} replayed={replayed} /></div>;
  }
  const round = rounds[index];
  const objective = mission.objectives.find((o) => o.id === round.objectiveId);
  const cover = MISSION_IMAGES[missionType];

  return (
    <section ref={top} tabIndex={-1} className="space-y-6 outline-none">
      <header className="space-y-3">
        {index === 0 && cover && (
          <Image
            src={cover}
            alt={`Illustration for ${mission.title}`}
            width={576}
            height={324}
            className="aspect-video w-full max-w-xl rounded-md border object-cover"
          />
        )}
        <h2>{mission.title}</h2>
        <p className="max-w-prose">{index === 0 ? `${REGION_PROFILES[region].settings[missionType]} ${mission.learningGoal}` : REGION_PROFILES[region].settings[missionType]}</p>
        <div className="flex items-center gap-4">
          <Progress value={(index / rounds.length) * 100} aria-label="Mission progress" className="max-w-xs flex-1" />
          <span className="text-muted-foreground">{objective?.title}, {index + 1} of {rounds.length}</span>
        </div>
      </header>
      <RoundView
        key={round.id}
        round={round}
        board={mission.board}
        scaffolding={scaffolding}
        onReplay={() => setReplayed((ids) => [...ids, ...round.targetIds])}
        onFinish={(score, selfRated) => {
          stopSpeaking();
          setResults((all) => [...all, { kind: round.kind, itemIds: round.targetIds, score, ...(selfRated && { selfRated }) }]);
          setIndex(index + 1);
        }}
      />
    </section>
  );
}

interface RoundViewProps {
  round: Round;
  board: string;
  scaffolding: number;
  onReplay: () => void;
  onFinish: (score: RoundResult["score"], selfRated: boolean) => void;
}

function RoundView({ round, board, scaffolding, onReplay, onFinish }: RoundViewProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [misses, setMisses] = useState(0);
  const [outcome, setOutcome] = useState<{ score: RoundResult["score"]; message: string; selfRated: boolean } | null>(null);
  const [voice, setVoice] = useState<SpeakOutcome | null>(null);
  const [showText, setShowText] = useState(false);
  const plays = useRef(0);
  const nextButton = useRef<HTMLButtonElement>(null);

  const hearing = round.kind === "hear_select" || round.kind === "hear_order";
  const reading = round.kind === "read_select" || round.kind === "read_order";
  const multiple = isOrder(round.kind);
  const options = round.optionIds.map(findItem).filter((item): item is MissionItem => Boolean(item));
  const targets = round.targetIds.map(findItem).filter((item): item is MissionItem => Boolean(item));

  useEffect(() => {
    if (!hearing) return;
    plays.current = 1;
    void speak(round.spoken).then(setVoice);
  }, [hearing, round.spoken]);

  // The answer opens below the menu, often off a phone's screen. Focusing Next brings it into view.
  useEffect(() => {
    if (outcome) nextButton.current?.focus();
  }, [outcome]);

  const finish = (score: RoundResult["score"], message: string, selfRated = false) => setOutcome({ score, message, selfRated });

  function miss() {
    const next = misses + 1;
    setMisses(next);
    if (next < MISSES_BEFORE_ANSWER) return;
    if (showText) finish(null, "Here's the answer. You read the words, so this isn't graded as listening.");
    else finish(0, "Here's the answer. It will come back in your reviews.");
  }

  function submit(choice: string[]) {
    // Reading the words turned this into a different exercise, so it is not graded as listening.
    if (isCorrectSelection(round, choice)) finish(showText ? null : (scoreForMisses(misses) as 0 | 0.5 | 1), "That's right.");
    else miss();
  }

  function choose(id: string) {
    if (outcome) return;
    if (!multiple) {
      setSelected([id]);
      submit([id]);
      return;
    }
    setSelected((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  }

  function spoken({ passed, selfRated }: SpeakingResult) {
    if (outcome) return;
    if (passed === null) finish(null, "Saved as practice. It won't count toward your accuracy.", selfRated);
    else if (passed) finish(scoreForMisses(misses) as 0 | 0.5 | 1, "Clear and understood.");
    else miss();
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <p className="font-semibold">{INSTRUCTIONS[round.kind]}</p>
        {(reading || showText) && <p lang="pt-PT" className="font-board text-4xl leading-tight font-semibold">{round.pt}</p>}
        {round.kind === "say_order" && <p className="font-board text-4xl leading-tight font-semibold">{round.en}</p>}
        {hearing && (
          <div className="flex flex-wrap items-center gap-3">
            <SpeakButton
              text={round.spoken}
              label="Play it again"
              slow
              onOutcome={setVoice}
              onPlay={() => {
                plays.current += 1;
                if (plays.current > 2) onReplay(); // one repeat is normal; more is a sign of friction
              }}
            />
            {!showText && <Button variant="ghost" onClick={() => setShowText(true)}>Show the words</Button>}
            <VoiceNotice outcome={voice} />
          </div>
        )}
      </div>

      {reading && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {options.map((item, i) => (
            <li key={item.id} className="flap" style={{ "--i": i } as React.CSSProperties}>
              <button
                type="button"
                aria-pressed={selected.includes(item.id)}
                disabled={Boolean(outcome)}
                onClick={() => choose(item.id)}
                className={cn(
                  "flex h-full w-full flex-col items-center gap-2 border-2 bg-card p-4 text-center leading-snug",
                  !outcome && "hover:border-tile",
                  selected.includes(item.id) && "border-tile bg-[#e8f0fb]",
                  outcome && round.targetIds.includes(item.id) && "border-kiosk bg-secondary",
                )}
              >
                <ItemArt icon={item.icon} size={56} />
                <span>{item.en}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {(hearing || round.kind === "say_item") && (
        <div className="bg-kiosk p-5 text-white sm:p-6">
          <h3 lang="pt-PT" className="mb-3 border-b border-kiosk-line pb-2 text-sun">{board}</h3>
          <ul>
            {options.map((item, i) => {
              const target = round.targetIds.includes(item.id);
              const picked = selected.includes(item.id);
              const row = (
                <>
                  {scaffolding >= 4 && <span className="grid size-10 shrink-0 place-items-center rounded bg-white"><ItemArt icon={item.icon} size={32} /></span>}
                  <span lang="pt-PT" className="font-board text-2xl">{item.label}</span>
                  {round.kind === "say_item" && target && <span className="ml-auto text-right">{item.en}</span>}
                </>
              );
              const style = "flex w-full items-center gap-4 border-b border-kiosk-line px-2 py-2.5 text-left";
              return (
                <li key={item.id} className="flap" style={{ "--i": i } as React.CSSProperties}>
                  {round.kind === "say_item" ? (
                    <div className={cn(style, target ? "bg-sun text-foreground" : "opacity-60")}>{row}</div>
                  ) : (
                    <button
                      type="button"
                      aria-pressed={picked}
                      disabled={Boolean(outcome)}
                      onClick={() => choose(item.id)}
                      className={cn(style, picked && "bg-white text-foreground", outcome && target && "bg-sun text-foreground", !outcome && !picked && "hover:bg-kiosk-deep")}
                    >
                      {row}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {isSpoken(round.kind) && (
        <SpeakingPad
          finished={Boolean(outcome)}
          reference={round.pt}
          model={round.kind === "say_item" ? round.spoken : undefined}
          mustInclude={round.kind === "say_order" ? targets.map((item) => item.label) : undefined}
          onResult={spoken}
        />
      )}
      {multiple && !isSpoken(round.kind) && !outcome && (
        <Button size="lg" disabled={selected.length === 0} onClick={() => submit(selected)}>{selected.length ? `Check ${selected.length} selected` : "Check"}</Button>
      )}

      <div aria-live="polite">
        {misses > 0 && !outcome && (
          <p className="font-semibold text-brick">
            {round.kind === "say_item" ? "Not quite. Listen to the model, then try once more." : round.kind === "say_order" ? "Not quite. Check what wasn't heard, then try once more." : multiple ? "Not quite. Change your selection and check again." : "Not that one. Try once more."}
          </p>
        )}
        {misses > 0 && !outcome && round.kind === "say_item" && <SpeakButton text={round.spoken} slow />}
        {outcome && (
          <div className="space-y-3 border-l-4 border-sun bg-card p-5">
            <p className="font-semibold">{outcome.message}</p>
            <SpeakLine text={round.spoken} slow>
              <p lang="pt-PT" className="text-xl font-semibold">{round.pt}</p>
              <p>{round.en}</p>
            </SpeakLine>
            {targets.map((item) => item.note && <p key={item.id} className="max-w-prose">{item.note}</p>)}
            <p className="text-sm">
              Look up{" "}
              {targets.map((item, i) => (
                <span key={item.id}>
                  {i > 0 && ", "}
                  <a className="underline" href={dictionaryLinks(item.headword).infopedia} target="_blank" rel="noreferrer">{item.headword}</a>
                </span>
              ))}{" "}
              in Infopédia
            </p>
            <Button ref={nextButton} size="lg" onClick={() => onFinish(outcome.score, outcome.selfRated)}>Next</Button>
          </div>
        )}
      </div>
    </div>
  );
}

function Summary({ missionType, doneLabel, onDone, results, replayed }: MissionGameProps & { results: RoundResult[]; replayed: string[] }) {
  const [saved, setSaved] = useState<{ accuracy: number | null } | "error" | null>(null);
  const started = useRef(false);

  async function save() {
    setSaved(null);
    try {
      setSaved(await completeMission({ missionType, rounds: results, replayedItemIds: replayed.slice(0, 60) }));
    } catch {
      setSaved("error");
    }
  }
  useEffect(() => {
    if (started.current) return; // React runs effects twice in development; save once
    started.current = true;
    void save();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const missed = [...new Set(results.filter((r) => r.score !== null && r.score < 1).flatMap((r) => r.itemIds))].map(findItem);
  const { skills, verdict } = judgeMission(results);
  const { realLife } = MISSIONS[missionType];
  return (
    <section className="space-y-5">
      <h2>{MISSIONS[missionType].title} complete</h2>
      <p aria-live="polite">
        {saved === null && "Saving…"}
        {saved === "error" && <span className="text-brick">Your results weren&apos;t saved. </span>}
        {saved && saved !== "error" && (saved.accuracy === null ? "Practice saved. Nothing was graded this time." : `You got ${Math.round(saved.accuracy * 100)}% on graded rounds.`)}
      </p>
      {saved === "error" && <Button variant="outline" onClick={save}>Save again</Button>}
      <VerdictLine what="mission" verdict={verdict} />
      <SkillScoreList skills={skills} />
      {missed.length > 0 && (
        <div className="space-y-2">
          <h3>Coming back for review</h3>
          <ul className="space-y-2">
            {missed.map((item) => item && (
              <li key={item.id}>
                <SpeakLine text={item.spoken ?? item.phrase}><strong lang="pt-PT">{item.phrase}</strong>, {item.en}</SpeakLine>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="space-y-2 border-l-4 border-sun bg-card p-5">
        <h3>Try it in real life</h3>
        <p className="max-w-prose"><strong>In Portugal:</strong> {realLife.inPortugal}</p>
        <p className="max-w-prose"><strong>Anywhere else:</strong> {realLife.anywhere}</p>
      </div>
      <Button size="lg" disabled={saved === null} onClick={() => onDone(results)}>{doneLabel}</Button>
    </section>
  );
}
