import { describe, expect, it } from "vitest";
import { BOARD_TURNS, HANGMAN_MISSES, markGuess, PAIRS, play, playMs, SPRINT_MS, startPlay, TRIVIA_MS, TRIVIA_TURNS, viewOf, type PlayState } from "@/lib/compete/engine";
import { isPublicName, suggestNames } from "@/lib/compete/names";
import { hiddenPhrase, hiddenWord, isRight, kindsFor, pickPairs, triviaQuestion, wordQuestion } from "@/lib/compete/questions";
import {
  addDays, compareEntrants, dayIn, leaguePoints, longestStreak, nextTier, placeOf, podStreak, POINTS, ratingChanges, splitPot, streak, weekOf, type Entrant,
} from "@/lib/compete/rules";
import { PROMPTS, shadowLines, TWISTERS } from "@/lib/compete/shadow";
import { DIFFICULTIES, DIRECTIONS, PHRASES, type GameId, type MatchSettings } from "@/lib/compete/types";
import { BADGES } from "@/lib/content/badges";
import { FACTS } from "@/lib/content/facts";
import { TRIVIA } from "@/lib/content/trivia";
import { seededRandom } from "@/lib/game/engine";
import { findBrazilianForms, normalize } from "@/lib/language/ptpt";
import { checkStoryLine } from "@/lib/story";
import { MockLanguageModelV4 } from "ai/test";

const EASY: MatchSettings = { difficulty: "starter", direction: "both" };
const T0 = 1_800_000_000_000;
const start = (game: GameId, seed = 7, settings = EASY) => startPlay(game, seed, settings, T0);
const answer = (state: PlayState) => state.question!.answer;
const wrong = (state: PlayState) => state.question!.options.find((option) => option.id !== state.question!.answer)?.id ?? "zzz";

describe("points, streaks and leagues", () => {
  it("pays the same for 5 minutes of speaking, 10 of reading and 15 typed words", () => {
    expect([10 * POINTS.speaking, 20 * POINTS.reading, 15 * POINTS.card]).toEqual([60, 60, 60]);
  });
  it("uses the learner's own calendar day, and weeks that start on Monday", () => {
    const late = new Date("2026-12-22T03:00:00Z");
    expect([dayIn("UTC", late), dayIn("America/Chicago", late)]).toEqual(["2026-12-22", "2026-12-21"]);
    expect(["2026-12-21", "2026-12-27", "2026-12-28"].map(weekOf)).toEqual(["2026-12-21", "2026-12-21", "2026-12-28"]);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("keeps a streak alive until today is over, and breaks it on a missed day", () => {
    const days = new Set(["2026-12-18", "2026-12-20", "2026-12-21"]);
    expect([streak(days, "2026-12-21"), streak(days, "2026-12-22"), streak(days, "2026-12-23")]).toEqual([2, 2, 0]);
    expect(longestStreak(days)).toBe(2);
  });
  it("counts a pod day only when everyone who had joined met the goal", () => {
    const ana = { joinedDay: "2026-12-01", goalDays: new Set(["2026-12-19", "2026-12-20", "2026-12-21"]) };
    const ben = { joinedDay: "2026-12-20", goalDays: new Set(["2026-12-20", "2026-12-21"]) };
    expect(podStreak([ana, ben], "2026-12-21")).toBe(2);
    expect(podStreak([ana], "2026-12-21")).toBe(0);
    expect(podStreak([ana, { ...ben, goalDays: new Set() }], "2026-12-21")).toBe(0);
  });
  const player = (userId: string, rating: number, score: number, ms = 1000, finished = true): Entrant => ({ userId, rating, score, ms, finished });
  it("moves ratings by the upset, breaks ties on time, and ranks no-shows last", () => {
    const even = ratingChanges([player("a", 1000, 10), player("b", 1000, 5)]);
    expect([even.get("a"), even.get("b")]).toEqual([16, -16]);
    expect(ratingChanges([player("a", 1000, 10), player("b", 1400, 5)]).get("a")).toBeGreaterThan(25);
    expect(compareEntrants(player("a", 0, 5, 900), player("b", 0, 5, 1000))).toBeLessThan(0);
    const group = [player("a", 1000, 9), player("b", 1000, 9), player("c", 1000, 50, 0, false)];
    expect(group.map((p) => placeOf(p, group))).toEqual([1, 1, 3]);
  });
  it("awards league points by place, and moves the top and bottom fifth", () => {
    expect([leaguePoints(1, 2, true), leaguePoints(2, 2, true), leaguePoints(2, 2, false)]).toEqual([30, 5, 0]);
    expect([nextTier(0, 1, 10, 60), nextTier(1, 10, 10, 5), nextTier(1, 5, 10, 20), nextTier(2, 1, 10, 60), nextTier(0, 1, 1, 60)]).toEqual([1, 0, 1, 2, 0]);
  });
  it("splits a pot without creating coins", () => {
    const pot = splitPot([{ id: "a", stake: 10, kept: true }, { id: "b", stake: 25, kept: true }, { id: "c", stake: 50, kept: false }]);
    expect(Object.fromEntries(pot)).toEqual({ a: 24, b: 60, c: 0 });
    expect([...splitPot([{ id: "a", stake: 10, kept: false }]).values()]).toEqual([0]);
  });
});

describe("questions", () => {
  it("can always be answered, and offers each choice once", () => {
    for (const difficulty of DIFFICULTIES) for (const direction of DIRECTIONS) {
      const kinds = kindsFor({ difficulty, direction });
      expect(kinds.length).toBeGreaterThan(0);
      for (let turn = 0; turn < 90; turn++) {
        const question = wordQuestion(turn * 31, turn, kinds, 6);
        expect(isRight(question, question.answer), question.answer).toBe(true);
        const labels = question.options.map((option) => option.label);
        expect(new Set(labels).size, labels.join(", ")).toBe(labels.length);
        if (question.kind === "unscramble") expect([...question.tiles].sort()).toEqual(question.answer.split(" ").sort());
      }
    }
  });
  it("gives both players the same question, and doesn't repeat a word early", () => {
    const kinds = kindsFor(EASY);
    expect(wordQuestion(5, 3, kinds, 4)).toEqual(wordQuestion(5, 3, kinds, 4));
    expect(new Set(Array.from({ length: 40 }, (_, turn) => wordQuestion(5, turn, kinds, 4).itemId)).size).toBe(40);
  });
  it("ties every trivia question to a sourced fact", () => {
    for (const entry of TRIVIA) {
      expect(FACTS.find((fact) => fact.id === entry.factId)?.sources.length, entry.question).toBeGreaterThan(0);
      expect(new Set([entry.answer, ...entry.wrong]).size).toBe(4);
    }
    expect(isRight(triviaQuestion(3, 2), triviaQuestion(3, 2).answer)).toBe(true);
  });
  it("uses European Portuguese everywhere", () => {
    const text = [...TWISTERS.map((line) => line.text), ...PROMPTS.map((prompt) => prompt.pt), ...PHRASES.map((phrase) => phrase.pt), ...TRIVIA.flatMap((entry) => [entry.answer, ...entry.wrong])];
    expect(text.flatMap(findBrazilianForms)).toEqual([]);
  });
  it("only accepts names from its own list", () => {
    const names = suggestNames(seededRandom(1));
    expect(names).toHaveLength(4);
    expect(names.every(isPublicName)).toBe(true);
    expect(["Curtis Moore", "Galo Azul", "Galo Azul 12 x", "Galo Azul 00012", "<b> Azul 123"].some(isPublicName)).toBe(false);
  });
  it("has one id per badge", () => expect(new Set(BADGES.map((badge) => badge.id)).size).toBe(BADGES.length));
});

describe("games", () => {
  it("never sends the answer with the question", () => {
    for (let seed = 0; seed < 40; seed++) {
      const state = start("sprint", seed, { difficulty: "sharp", direction: "both" });
      const view = viewOf(state, T0);
      expect(Object.keys(view.question!).sort()).toEqual(["kind", "options", "prompt", "tiles"]);
      expect(view.feedback).toBeNull();
    }
    expect(JSON.stringify(viewOf(start("word"), T0))).not.toContain(hiddenWord(7).item.phrase);
    expect(JSON.stringify(viewOf(start("hangman"), T0))).not.toContain(hiddenPhrase(7).label);
    expect(viewOf(start("pairs"), T0).cards!.every((card) => card.text === null)).toBe(true);
  });
  it("sprint: rewards speed, and stops at 60 seconds on the server's clock", () => {
    const first = start("sprint");
    const fast = play(first, { type: "answer", value: answer(first) }, T0 + 500);
    const slow = play(first, { type: "answer", value: answer(first) }, T0 + 9000);
    expect([fast.score, slow.score]).toEqual([15, 10]);
    expect(play(first, { type: "answer", value: wrong(first) }, T0 + 500).score).toBe(0);
    expect(play(first, { type: "tick" }, T0 + 1000)).toBe(first);
    const late = play(fast, { type: "answer", value: answer(fast) }, T0 + SPRINT_MS + 5000);
    expect([late.score, late.finishedAt]).toEqual([15, T0 + SPRINT_MS]);
    expect(play(late, { type: "answer", value: "x" }, T0)).toBe(late);
  });
  it("trivia: ends after ten, and running out of time is a miss", () => {
    let state = start("trivia");
    state = play(state, { type: "tick" }, T0 + TRIVIA_MS);
    expect([state.right, state.turn, state.feedback?.source?.url.startsWith("http")]).toEqual([0, 1, true]);
    for (let i = 1; i < TRIVIA_TURNS; i++) state = play(state, { type: "answer", value: answer(state) }, state.askedAt + 1000);
    expect([state.right, state.finishedAt !== null]).toEqual([9, true]);
  });
  it("board: moves only on a right answer", () => {
    let state = start("board");
    for (let i = 0; i < BOARD_TURNS; i++) {
      state = play(state, { type: "step", steps: 3 }, T0);
      expect(play(state, { type: "step", steps: 1 }, T0)).toBe(state);
      state = play(state, { type: "answer", value: i === 0 ? "nope" : answer(state) }, T0);
    }
    expect([state.position, state.score, state.finishedAt]).toEqual([21, 21, T0]);
  });
  it("pairs: a perfect game scores 100 and a miss costs points", () => {
    const text = pickPairs(7, PAIRS);
    const reveal = (state: PlayState, card: number) => viewOf(play({ ...state, open: null, matched: [] }, { type: "flip", card }, T0), T0).cards![card].text;
    const solve = (state: PlayState) => {
      const faces = Array.from({ length: PAIRS * 2 }, (_, card) => reveal(state, card));
      for (const item of text) for (const face of [item.phrase, item.en]) state = play(state, { type: "flip", card: faces.indexOf(face) }, T0 + 1);
      return state;
    };
    expect(solve(start("pairs")).score).toBe(100);
    const faces = Array.from({ length: PAIRS * 2 }, (_, card) => reveal(start("pairs"), card));
    let missed = play(start("pairs"), { type: "flip", card: faces.indexOf(text[0].phrase) }, T0);
    missed = play(missed, { type: "flip", card: faces.indexOf(text[1].en) }, T0);
    expect(missed.missed).toHaveLength(2);
    expect(solve(missed).score).toBe(96);
  });
  it("word: marks repeated letters once, ignores accents and repeats", () => {
    expect(markGuess("aabc", "abca")).toEqual(["hit", "near", "near", "near"]);
    expect(markGuess("aaaa", "abca")).toEqual(["hit", "miss", "miss", "hit"]);
    const state = start("word");
    const { letters, item } = hiddenWord(7);
    const missed = play(state, { type: "guess", word: "x".repeat(letters.length) }, T0);
    expect(play(missed, { type: "guess", word: "x".repeat(letters.length) }, T0)).toBe(missed);
    expect(play(missed, { type: "guess", word: "x" }, T0)).toBe(missed);
    const won = play(missed, { type: "guess", word: item.label }, T0);
    expect([won.score, won.feedback?.right]).toEqual([85, true]);
  });
  it("hangman: every phrase can be won, and seven misses lose", () => {
    for (let seed = 0; seed < 400; seed++) {
      let state = start("hangman", seed);
      for (const letter of new Set(normalize(hiddenPhrase(seed).label).replace(/[^a-z]/g, ""))) state = play(state, { type: "letter", letter }, T0);
      expect(state.score, hiddenPhrase(seed).label).toBe(100);
    }
    let lost = start("hangman");
    const absent = [..."abcdefghijklmnopqrstuvwxyz"].filter((letter) => !normalize(hiddenPhrase(7).label).includes(letter));
    for (const letter of absent.slice(0, HANGMAN_MISSES)) lost = play(lost, { type: "letter", letter }, T0);
    expect([lost.score, lost.finishedAt, lost.feedback?.right]).toEqual([0, T0, false]);
  });
  it("speaking: counts each line once, and times only the recordings", () => {
    let state = start("shadow");
    state = play(state, { type: "speech", turn: 0, score: 80, ms: 4000 }, T0 + 60_000);
    expect(play(state, { type: "speech", turn: 0, score: 90, ms: 1 }, T0)).toBe(state);
    for (let turn = 1; turn < shadowLines(7).length; turn++) state = play(state, { type: "speech", turn, score: 50, ms: 3000 }, T0 + 90_000);
    expect([state.score, playMs(state), state.right, state.finishedAt]).toEqual([230, 13_000, 1, T0 + 90_000]);
  });
});

describe("story relay", () => {
  const model = (reply: object) => new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: "text" as const, text: JSON.stringify(reply) }], finishReason: { unified: "stop" as const, raw: undefined },
      usage: { inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 }, outputTokens: { total: 1, text: 1, reasoning: 0 } }, warnings: [],
    }),
  });
  it("catches a Brazilian form without asking the AI", async () => {
    const mock = model({});
    expect(await checkStoryLine(() => mock, [], "O ônibus chegou.")).toMatchObject({ verdict: "brazilian", reason: expect.stringContaining("autocarro") });
    expect(mock.doGenerateCalls).toHaveLength(0);
  });
  it("drops a correction that is itself Brazilian", async () => {
    const mock = model({ verdict: "mistake", corrected: "O ônibus chegou.", reason: "Wrong verb." });
    expect(await checkStoryLine(() => mock, ["Era uma vez um rei."], "O autocarro chegaram.")).toEqual({ verdict: "mistake", corrected: "", reason: "Wrong verb." });
  });
});
