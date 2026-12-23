import type { ActivityKind, CompletedRound } from "@/lib/game/types";

/**
 * What counts as "good enough", in one place. Pure functions: no database, no React.
 * The reasoning and sources are in docs/STANDARDS.md. Change a number there and here together.
 */
export const SKILLS = ["speech", "listening", "visual"] as const;
export type Skill = (typeof SKILLS)[number];

export const SKILL_LABELS: Record<Skill, string> = {
  speech: "Speaking",
  listening: "Listening",
  visual: "Reading and pictures",
};

export const SKILL_OF: Record<ActivityKind, Skill> = {
  say_item: "speech",
  say_order: "speech",
  hear_select: "listening",
  hear_order: "listening",
  read_select: "visual",
  read_order: "visual",
};

/** CIPLE, the University of Lisbon's A2 exam. Weights are the share of the final mark. */
export const CIPLE = {
  pass: 0.55,
  good: 0.7,
  veryGood: 0.85,
  weights: { "Reading and writing": 0.45, Listening: 0.3, Speaking: 0.25 },
} as const;

/**
 * What blind guessing earns on our easiest round: four options, full credit for the first try and
 * half for the second. 1/4 × 1 + (3/4 × 1/3) × 0.5 = 0.375.
 */
export const GUESS_SCORE = 0.375;

/** The app score a learner needs to reach a given exam mark once lucky guesses are taken out. */
export function barFor(examMark: number): number {
  return GUESS_SCORE + examMark * (1 - GUESS_SCORE);
}

/**
 * One bar for missions, sessions and skills: 80%. It sits between barFor(pass) = 72% and
 * barFor(good) = 81%, so meeting it leaves a margin over a bare pass.
 */
export const STANDARD = 0.8;
export const STRONG = 0.9;
export const FAMILIAR = 0.72;

/**
 * Pronunciation score that counts as understood. Microsoft marks a word mispronounced below 60, and
 * the CEFR asks A2 speakers to be understandable, not native-like. Not validated for Portuguese:
 * tune it with real recordings.
 */
export const SPEECH_PASS_SCORE = 60;

/** One good day proves little, so a skill needs this much evidence before it gets a level. */
export const EVIDENCE = { rounds: 12, days: 3, latest: 24 } as const;

/**
 * Days until the next review that show a word has stuck. The schedule runs 1, 3, about 7, then about
 * 17 days, and only spoken or typed recall on a later day widens it, so 14+ means at least three of those.
 */
export const KEPT_INTERVAL_DAYS = 14;

export interface SkillScore {
  /** 0–1, or null when nothing was graded. */
  score: number | null;
  graded: number;
}
export type SkillScores = Record<Skill, SkillScore>;
type ScoredRound = Pick<CompletedRound, "kind" | "score">;

const share = (values: readonly number[]) => (values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null);

export function scoreSkills(rounds: readonly ScoredRound[]): SkillScores {
  const forSkill = (skill: Skill): SkillScore => {
    const scores = rounds.filter((r) => SKILL_OF[r.kind] === skill && r.score !== null).map((r) => r.score as number);
    return { score: share(scores), graded: scores.length };
  };
  return { speech: forSkill("speech"), listening: forSkill("listening"), visual: forSkill("visual") };
}

/** "partial" means everything measured was good enough, but at least one skill wasn't measured. */
export type Verdict = "met" | "partial" | "not_yet" | "unmeasured";

function verdictFor(scores: ReadonlyArray<number | null>): Verdict {
  const measured = scores.filter((score): score is number => score !== null);
  if (measured.length === 0) return "unmeasured";
  if (measured.some((score) => score < STANDARD)) return "not_yet";
  return measured.length === scores.length ? "met" : "partial";
}

export function judgeMission(rounds: readonly ScoredRound[]): { skills: SkillScores; verdict: Verdict } {
  const skills = scoreSkills(rounds);
  return { skills, verdict: verdictFor(SKILLS.map((skill) => skills[skill].score)) };
}

/** For moving on: listening and reading must both be graded and good enough. Speaking counts only if it could be scored. */
export function missionMeetsStandard(rounds: readonly ScoredRound[]): boolean {
  const { speech, listening, visual } = scoreSkills(rounds);
  return (listening.score ?? 0) >= STANDARD && (visual.score ?? 0) >= STANDARD && (speech.score ?? 1) >= STANDARD;
}

export interface SessionEvidence {
  rounds: readonly ScoredRound[];
  /** Recall of words due from earlier days. Empty when nothing was due. */
  earlier: readonly boolean[];
  /** The exit check on today's words. */
  today: readonly boolean[];
}

export function judgeSession({ rounds, earlier, today }: SessionEvidence) {
  const skills = scoreSkills(rounds);
  const recall = { earlier: share(earlier.map(Number)), today: share(today.map(Number)) };
  const required = [...SKILLS.map((skill) => skills[skill].score), recall.today];
  if (recall.earlier !== null) required.push(recall.earlier); // nothing due is not a gap
  return { skills, recall, verdict: verdictFor(required) };
}

export type Familiarity = "unmeasured" | "gathering" | "new" | "familiar" | "secure" | "strong";

export const FAMILIARITY_LABELS: Record<Familiarity, string> = {
  unmeasured: "Not measured yet",
  gathering: "Needs more rounds",
  new: "New",
  familiar: "Familiar",
  secure: "Meets the standard",
  strong: "Strong",
};

export interface SkillProgress extends SkillScore {
  days: number;
  level: Familiarity;
}

export interface Progress {
  skills: Record<Skill, SkillProgress>;
  words: { kept: number; total: number };
  /** Every skill meets the standard and most words have stuck. Practice evidence, never an exam result. */
  ready: boolean;
}

export interface Play {
  completedAt: Date;
  rounds: readonly ScoredRound[];
}

function familiarity(score: number | null, graded: number, days: number): Familiarity {
  if (score === null) return "unmeasured";
  if (graded < EVIDENCE.rounds || days < EVIDENCE.days) return "gathering";
  return score >= STRONG ? "strong" : score >= STANDARD ? "secure" : score >= FAMILIAR ? "familiar" : "new";
}

/** Looks at the latest graded rounds only, so an early bad week doesn't follow the learner around. */
export function judgeProgress(plays: readonly Play[], words: { kept: number; total: number }): Progress {
  const newestFirst = [...plays].sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime());
  const forSkill = (skill: Skill): SkillProgress => {
    const latest = newestFirst
      .flatMap((play) => play.rounds.map((round) => ({ ...round, day: play.completedAt.toISOString().slice(0, 10) })))
      .filter((round) => SKILL_OF[round.kind] === skill && round.score !== null)
      .slice(0, EVIDENCE.latest);
    const score = share(latest.map((round) => round.score as number));
    const days = new Set(latest.map((round) => round.day)).size;
    return { score, graded: latest.length, days, level: familiarity(score, latest.length, days) };
  };
  const skills = { speech: forSkill("speech"), listening: forSkill("listening"), visual: forSkill("visual") };
  const steady = SKILLS.every((skill) => skills[skill].level === "secure" || skills[skill].level === "strong");
  return { skills, words, ready: steady && words.total > 0 && words.kept / words.total >= STANDARD };
}

const ADVICE: Record<Skill, string> = {
  speech: "Speaking: play the line, say it, then say it again without the audio. Fix the marked words first. Aim to be understood, not to sound native.",
  listening: "Listening: replay a mission and leave the words hidden. Use the slow button once, then listen again at full speed.",
  visual: "Reading: replay a mission and read each line aloud before you look at the pictures.",
};

/** Turns the results into what to do next, weakest skill first. */
export function nextSteps({ skills, words, ready }: Progress): string[] {
  if (ready) return ["You meet the app's standard for the words it teaches. That isn't A2 yet: the exam expects a much wider vocabulary, longer texts and writing. Add a course or a teacher, then try CAPLE's model exam."];
  const weak = SKILLS.filter((s) => skills[s].level === "new" || skills[s].level === "familiar").sort(
    (a, b) => (skills[a].score ?? 0) - (skills[b].score ?? 0),
  );
  const steps = weak.map((skill) => ADVICE[skill]);
  const thin = SKILLS.filter((s) => skills[s].level === "gathering");
  if (thin.length) {
    steps.push(`Keep playing on different days. A level needs ${EVIDENCE.rounds} graded rounds over ${EVIDENCE.days} days, and ${thin.map((s) => SKILL_LABELS[s].toLowerCase()).join(" and ")} ${thin.length === 1 ? "isn't" : "aren't"} there yet.`);
  }
  for (const skill of SKILLS.filter((s) => skills[s].level === "unmeasured")) {
    steps.push(
      skill === "speech"
        ? "Speaking hasn't been scored. That needs a recording and a connected scoring service. Until then, practice with a person who speaks Portuguese."
        : `${SKILL_LABELS[skill]} hasn't been measured. Finish a mission to get a first score.`,
    );
  }
  if (words.kept < words.total) steps.push("Do quick recall whenever words are due. Remembering a word days later is what makes it last.");
  return steps;
}

/** Up to `limit` of today's words for the exit check: missed ones first, then the ones met longest ago. */
export function exitCheckIds(rounds: ReadonlyArray<Pick<CompletedRound, "itemIds" | "score">>, limit = 5): string[] {
  const missed = rounds.filter((r) => r.score !== null && r.score < 1).flatMap((r) => r.itemIds);
  return [...new Set([...missed, ...rounds.flatMap((r) => r.itemIds)])].slice(0, limit);
}
