import type { CefrLevel, MissionType } from "@/lib/domain";

/**
 * Session Rotation Engine. Pure function: same input, same plan, so it is easy to test and tune.
 *
 * Every round ends in a break or in the end of the session. The mix shifts by learning phase:
 *   1 Foundation   patterns and games
 *   2 Input        adds short stories and messages to write
 *   3 Output       adds tutor role-play
 *   4 Real world   adds journaling with corrections
 */
export type Phase = 1 | 2 | 3 | 4;

export type Block =
  | { kind: "review" }
  | { kind: "lesson"; id: string }
  | { kind: "story"; id: string }
  | { kind: "writing"; id: string }
  | { kind: "game"; mission: MissionType }
  | { kind: "tutor"; mode: "roleplay" | "journal"; mission: MissionType }
  | { kind: "fact"; index: number }
  | { kind: "break"; minutes: number }
  /** Typed recall of today's words, once other things have come between. */
  | { kind: "check" };

export const PHASE_NAMES: Record<Phase, string> = {
  1: "Foundation",
  2: "Comprehensible input",
  3: "Speaking and feedback",
  4: "Real-world practice",
};

/** Finished units move the phase on. Playing more without meeting the standard doesn't. */
export function phaseFor(unitsDone: number, cefr: CefrLevel): Phase {
  const earned = unitsDone < 1 ? 1 : unitsDone < 4 ? 2 : unitsDone < 9 ? 3 : 4;
  const floor = cefr === "B2" ? 4 : cefr === "B1" ? 3 : cefr === "A2" ? 2 : 1;
  return Math.max(earned, floor) as Phase;
}

export interface RotationInput {
  phase: Phase;
  /** Completed missions so far, so facts don't repeat. */
  step: number;
  lessons: readonly [string, string];
  text: { kind: "story" | "writing"; id: string };
  /** The current unit's mission, then a different one. */
  missions: readonly [MissionType, MissionType];
  dueReviews: number;
  tutorAvailable: boolean;
  breakMinutes?: number;
}

export function buildRotation(input: RotationInput): Block[] {
  const { phase, step, lessons, text, missions, dueReviews, tutorAvailable, breakMinutes = 3 } = input;
  // A journal has no mission, so on those days the one game takes turns between the two.
  const journal = phase === 4 && tutorAvailable;
  const blocks: Block[] = [];
  if (dueReviews > 0) blocks.push({ kind: "review" });
  blocks.push(
    { kind: "lesson", id: lessons[0] },
    { kind: "game", mission: journal && step % 2 === 1 ? missions[1] : missions[0] },
    { kind: "fact", index: step },
    { kind: "break", minutes: breakMinutes },
    phase === 1 ? { kind: "lesson", id: lessons[1] } : text,
  );
  if (phase >= 3 && tutorAvailable) {
    blocks.push({ kind: "tutor", mode: phase === 3 ? "roleplay" : "journal", mission: missions[1] });
  } else {
    blocks.push({ kind: "game", mission: missions[1] });
  }
  blocks.push({ kind: "check" }, { kind: "fact", index: step + 1 });
  return blocks;
}
