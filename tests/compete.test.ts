import { describe, expect, it } from "vitest";
import { DOMINO_HAND, DOMINO_LINKS, dominoRound } from "@/lib/compete/dominoes";
import { BOARD_TURNS, HANGMAN_MISSES, markGuess, MAX_PAUSE_MS, PAIRS, play, playMs, SPRINT_MS, startPlay, TRIVIA_MS, TRIVIA_TURNS, viewOf, WORD_PAIRS, type PlayState } from "@/lib/compete/engine";
import { isPublicName, suggestNames } from "@/lib/compete/names";
import { BANK } from "@/lib/content/bank";
import { hiddenPhrase, hiddenWord, isRight, kindsFor, pickPairs, pickWordPairs, questionsWord, triviaQuestion, wordQuestion } from "@/lib/compete/questions";
import {
  addDays, compareEntrants, dayIn, leaguePoints, longestStreak, nextTier, placeOf, playPoints, podStreak, POINTS, ratingChanges, splitPot, streak, weekOf, type Entrant,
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
    const ana = { joinedDay: "2026-12-01", today: "2026-12-21", goalDays: new Set(["2026-12-19", "2026-12-20", "2026-12-21"]) };
    const ben = { joinedDay: "2026-12-20", today: "2026-12-21", goalDays: new Set(["2026-12-20", "2026-12-21"]) };
    expect(podStreak([ana, ben])).toBe(2);
    expect(podStreak([ana])).toBe(0);
    expect(podStreak([ana, { ...ben, goalDays: new Set() }])).toBe(0);
  });
  const run = (from: number, to: number) => new Set(Array.from({ length: to - from + 1 }, (_, i) => addDays("2026-12-01", from + i - 1)));
  it("keeps a pod day open until it has ended for every member", () => {
    const lisbon = { joinedDay: "2026-12-01", today: "2026-12-22", goalDays: run(1, 21) };
    const la = { joinedDay: "2026-12-01", today: "2026-12-21", goalDays: run(1, 20) };
    expect(podStreak([lisbon, la])).toBe(20); // 1 a.m. in Lisbon, still the 21st in Los Angeles
    expect(podStreak([lisbon, { ...la, goalDays: run(1, 21) }])).toBe(21);
    expect(podStreak([lisbon, { ...la, today: "2026-12-22" }])).toBe(0); // the 21st is over there too, and was missed
  });
  it("doesn't hold a new member to the day they joined", () => {
    const pair = { joinedDay: "2026-12-01", today: "2026-12-22", goalDays: run(1, 21) };
    const late = { joinedDay: "2026-12-20", today: "2026-12-22", goalDays: run(21, 21) };
    expect(podStreak([pair, pair, late])).toBe(21);
    expect(podStreak([pair, pair, { ...late, goalDays: new Set<string>() }])).toBe(0); // the day after does count
    expect(podStreak([pair, late])).toBe(1); // two people need to be there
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
        // The browser sees option ids, so they must say nothing about the item.
        expect(question.options.map((option) => option.id)).toEqual(question.options.map((_, i) => String(i)));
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
  it("gives 20 Questions a different word each round", () => {
    const words = Array.from({ length: 20 }, (_, i) => questionsWord(900_000 + i).id);
    expect(new Set(words).size).toBe(20);
  });
  it("ties every trivia question to a sourced fact", () => {
    for (const entry of TRIVIA) {
      expect(FACTS.find((fact) => fact.id === entry.factId)?.sources.length, entry.question).toBeGreaterThan(0);
      expect(new Set([entry.answer, ...entry.wrong]).size).toBe(4);
    }
    expect(isRight(triviaQuestion(3, 2), triviaQuestion(3, 2).answer)).toBe(true);
  });
  it("uses European Portuguese everywhere", () => {
    const text = [
      ...TWISTERS.map((line) => line.text),
      ...PROMPTS.map((prompt) => prompt.pt),
      ...PHRASES.map((phrase) => phrase.pt),
      ...TRIVIA.flatMap((entry) => [entry.answer, ...entry.wrong]),
      ...DOMINO_LINKS.flatMap((link) => [link.form, link.speak]),
    ];
    expect(text.flatMap(findBrazilianForms)).toEqual([]);
  });
  it("gives every domino link a unique trigger and form", () => {
    expect(new Set(DOMINO_LINKS.map((link) => link.trigger)).size).toBe(DOMINO_LINKS.length);
    expect(new Set(DOMINO_LINKS.map((link) => link.form)).size).toBe(DOMINO_LINKS.length);
    expect(DOMINO_LINKS.length).toBeGreaterThanOrEqual(DOMINO_HAND * 3);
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
    expect(playMs(late)).toBe(500); // ties go to whoever got their last right answer first
  });
  it("earns points for playing, not for leaving a game open", () => {
    let state = start("hangman");
    let now = T0;
    for (const letter of new Set(normalize(hiddenPhrase(7).label).replace(/[^a-z]/g, ""))) state = play(state, { type: "letter", letter }, (now += 1000));
    const quick = state.activeMs;
    expect([state.score, quick]).toEqual([100, now - T0]);
    state = start("hangman");
    now = T0 + 5 * 60_000;
    for (const letter of new Set(normalize(hiddenPhrase(7).label).replace(/[^a-z]/g, ""))) state = play(state, { type: "letter", letter }, (now += 1000));
    expect(state.activeMs).toBe(quick - 1000 + MAX_PAUSE_MS);
    expect(playPoints(state.activeMs, state.right)).toBeLessThan(5);
    expect(play(start("trivia"), { type: "tick" }, T0 + TRIVIA_MS).activeMs).toBe(0);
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
  it("word_match: matches pairs cleanly, flags misses, and never leaks the mapping", () => {
    const startState = start("word_match");
    const view = viewOf(startState, T0);
    expect(view.wordPairs?.left).toHaveLength(WORD_PAIRS);
    expect(view.wordPairs?.right).toHaveLength(WORD_PAIRS);
    expect(view.wordPairs?.left.every((item) => !item.matched)).toBe(true);
    const items = startState.words!;
    const rightIndexFor = (leftIdx: number) => view.wordPairs!.right.findIndex((entry) => entry.text === items[leftIdx].en);
    // Miss first
    const wrongRight = (rightIndexFor(0) + 1) % WORD_PAIRS;
    const missed = play(startState, { type: "pair", left: 0, right: wrongRight }, T0 + 500);
    expect(missed.missed).toEqual([0, wrongRight]);
    expect(missed.feedback?.right).toBe(false);
    // Solve all pairs
    let state = missed;
    for (let left = 0; left < WORD_PAIRS; left++) {
      state = play(state, { type: "pair", left, right: rightIndexFor(left) }, T0 + 1000 + left * 500);
    }
    expect(state.finishedAt).not.toBeNull();
    expect(state.score).toBe(92);
    expect(play(state, { type: "pair", left: 0, right: rightIndexFor(0) }, T0 + 9000)).toBe(state);
  });
  it("word_match: deals only words that have come out, and keeps its board when the bank grows", () => {
    const early = new Date("2026-12-24T12:00:00Z");
    const hidden = new Set(BANK.filter((pack) => pack.from > "2026-12-24").flatMap((pack) => pack.entries.map((entry) => entry.left)));
    for (let seed = 0; seed < 200; seed++) expect(pickWordPairs(seed, WORD_PAIRS, early).filter((word) => hidden.has(word.phrase))).toEqual([]);
    const first = startPlay("word_match", 7, EASY, early.getTime());
    const second = startPlay("word_match", 7, EASY, new Date("2027-02-01T12:00:00Z").getTime(), first.words);
    expect(viewOf(second, T0).wordPairs).toEqual(viewOf(first, T0).wordPairs);
    expect(viewOf(second, T0)).not.toHaveProperty("words");
  });
  it("dominoes: enforces grammar order, hides step ids, and scores misses", () => {
    const startState = start("dominoes");
    const view = viewOf(startState, T0);
    expect(view.dominoes?.hand).toHaveLength(DOMINO_HAND);
    expect(view.dominoes?.chain).toEqual([]);
    expect(JSON.stringify(view.dominoes)).not.toContain("\"step\"");
    const round = dominoRound(7, DOMINO_HAND);
    const tileForStep = (step: number) => round.hand.findIndex((tile) => tile.step === step);
    // Wrong tile first
    const wrongTile = tileForStep(1);
    const missed = play(startState, { type: "place", tile: wrongTile }, T0 + 500);
    expect(missed.missed).toEqual([wrongTile]);
    expect(missed.feedback?.right).toBe(false);
    // Place all tiles in order
    let state = missed;
    for (let step = 0; step < DOMINO_HAND; step++) {
      state = play(state, { type: "place", tile: tileForStep(step) }, T0 + 1000 + step * 500);
    }
    expect(state.finishedAt).not.toBeNull();
    expect(state.score).toBe(88);
    expect(viewOf(state, T0 + 5000).dominoes?.openPrompt).toBeNull();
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
