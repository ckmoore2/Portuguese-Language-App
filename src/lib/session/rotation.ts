import type { CefrLevel, MissionType } from "@/lib/domain";

/**
 * Session Rotation Engine. Pure function: same input, same plan, so it is easy to test and tune.
 *
 * Every round ends in a break or in the end of the session. The mix shifts by learning phase:
 *   1 Foundation   patterns and games
 *   2 Input        adds short graded stories
 *   3 Output       adds tutor role-play
 *   4 Real world   adds journaling with corrections
 */
export type Phase = 1 | 2 | 3 | 4;

export type Block =
  | { kind: "review" }
  | { kind: "lesson"; index: number }
  | { kind: "story"; index: number }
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

export function phaseFor(sessionsCompleted: number, cefr: CefrLevel): Phase {
  const earned = sessionsCompleted < 3 ? 1 : sessionsCompleted < 8 ? 2 : sessionsCompleted < 15 ? 3 : 4;
  const floor = cefr === "B2" ? 4 : cefr === "B1" ? 3 : cefr === "A2" ? 2 : 1;
  return Math.max(earned, floor) as Phase;
}

export interface RotationInput {
  phase: Phase;
  /** Completed missions so far; advances lessons, facts and missions so sessions do not repeat. */
  step: number;
  missions: readonly MissionType[];
  dueReviews: number;
  tutorAvailable: boolean;
  breakMinutes?: number;
}

export function buildRotation(input: RotationInput): Block[] {
  const { phase, step, missions, dueReviews, tutorAvailable, breakMinutes = 3 } = input;
  if (missions.length === 0) throw new Error("buildRotation needs at least one mission");
  const missionAt = (offset: number) => missions[(step + offset) % missions.length];

  const blocks: Block[] = [];
  if (dueReviews > 0) blocks.push({ kind: "review" });
  blocks.push(
    { kind: "lesson", index: step },
    { kind: "game", mission: missionAt(0) },
    { kind: "fact", index: step },
    { kind: "break", minutes: breakMinutes },
  );

  const opener: Block = phase === 1 ? { kind: "lesson", index: step + 1 } : { kind: "story", index: step };
  blocks.push(opener);
  if (phase >= 3 && tutorAvailable) {
    blocks.push({ kind: "tutor", mode: phase === 3 ? "roleplay" : "journal", mission: missionAt(0) });
  } else {
    blocks.push({ kind: "game", mission: missionAt(1) });
  }
  blocks.push({ kind: "check" }, { kind: "fact", index: step + 1 });
  return blocks;
}
