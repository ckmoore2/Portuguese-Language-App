import { seededRandom, shuffle } from "@/lib/game/engine";
import { normalize } from "@/lib/language/ptpt";
import type { Recall } from "@/lib/session/srs";
import { DOMINO_HAND, dominoRound } from "./dominoes";
import { hiddenPhrase, hiddenWord, isRight, kindsFor, pickPairs, pickWordPairs, triviaQuestion, wordQuestion, type PairWord, type Question } from "./questions";
import { shadowLines } from "./shadow";
import type { Action, Feedback, GameId, Mark, MatchSettings, PlayView } from "./types";

/**
 * Every game is a small state machine that runs on the server. The browser sends a move and gets back
 * a view with no answers in it, so scores, clocks and wins can't be made up on the player's device.
 */
export interface PlayState {
  game: GameId;
  seed: number;
  settings: MatchSettings;
  startedAt: number;
  finishedAt: number | null;
  /** When the current question was shown. */
  askedAt: number;
  turn: number;
  score: number;
  right: number;
  question: Question | null;
  feedback: Feedback | null;
  recalls: { itemId: string; recall: Recall }[];
  position: number;
  steps: number | null;
  /** Pairs: indexes of matched cards, the one open card, and the last pair that missed. */
  matched: number[];
  open: number | null;
  missed: number[];
  /** Word Pairs only: the words on the board. Kept here, because the bank they come from grows while matches are open. */
  words?: readonly PairWord[];
  /** Word: guesses so far. Hangman: letters tried. */
  tried: string[];
  /** Speaking only: total recording time. */
  spokenMs: number;
  /** When the last right answer came in. Breaks ties in timed quizzes. */
  rightAt: number | null;
  /** When the last move that counted came in, and the playing time so far with long pauses cut short. */
  movedAt: number;
  activeMs: number;
}
/** Only the server creates a speech move, after scoring the recording itself. */
export type Move = Action | { type: "speech"; turn: number; score: number; ms: number };

export const SPRINT_MS = 60_000;
export const TRIVIA_TURNS = 10;
export const TRIVIA_MS = 20_000;
export const BOARD_TURNS = 8;
export const BOARD_STOPS = BOARD_TURNS * 3;
export const PAIRS = 6;
export const WORD_PAIRS = 8;
export const WORD_TRIES = 6;
export const HANGMAN_MISSES = 7;
/** Allowance for a slow connection. */
const GRACE_MS = 1500;
/** A pause longer than this earns nothing extra, so leaving a game open isn't practice. */
export const MAX_PAUSE_MS = 15_000;
const BONUS_MS = 8000;
const BONUS = 5;

const BOARD_KINDS = { 1: ["meaning"], 2: ["listen", "portuguese"], 3: ["type", "unscramble"] } as const;

export function startPlay(game: GameId, seed: number, settings: MatchSettings, now: number, words?: readonly PairWord[]): PlayState {
  const state: PlayState = {
    game, seed, settings, startedAt: now, finishedAt: null, askedAt: now, turn: 0, score: 0, right: 0, question: null, feedback: null,
    recalls: [], position: 0, steps: null, matched: [], open: null, missed: [], tried: [], spokenMs: 0,
    rightAt: null, movedAt: now, activeMs: 0,
    ...(game === "word_match" && { words: words ?? pickWordPairs(seed, WORD_PAIRS, new Date(now)) }),
  };
  return { ...state, question: nextQuestion(state) };
}

function nextQuestion(state: PlayState): Question | null {
  if (state.game === "sprint") return wordQuestion(state.seed, state.turn, kindsFor(state.settings), state.settings.difficulty === "sharp" ? 6 : 4);
  if (state.game === "trivia" && state.turn < TRIVIA_TURNS) return triviaQuestion(state.seed, state.turn);
  return null;
}

const finish = (state: PlayState, now: number): PlayState => ({ ...state, finishedAt: now, question: null });
const speedBonus = (ms: number) => Math.max(0, Math.round(BONUS * (1 - ms / BONUS_MS)));

/** Returns the same object when the move doesn't apply, for example a second tap on one answer. */
export function play(state: PlayState, move: Move, now: number): PlayState {
  const next = applyMove(state, move, now);
  if (next === state) return state;
  // Games saved before these fields existed don't have them.
  // Running out of time isn't practice, so it adds nothing.
  const pause = move.type === "tick" ? 0 : Math.max(0, now - (state.movedAt ?? state.startedAt));
  return { ...next, movedAt: now, activeMs: (state.activeMs ?? 0) + Math.min(pause, MAX_PAUSE_MS) };
}

function applyMove(state: PlayState, move: Move, now: number): PlayState {
  if (state.finishedAt !== null) return state;
  switch (state.game) {
    case "sprint":
    case "trivia":
      return playQuiz(state, move, now);
    case "board":
      return playBoard(state, move, now);
    case "pairs":
      return playPairs(state, move, now);
    case "word_match":
      return playWordMatch(state, move, now);
    case "dominoes":
      return playDominoes(state, move, now);
    case "word":
      return playWord(state, move, now);
    case "hangman":
      return playHangman(state, move, now);
    case "shadow":
      return playShadow(state, move, now);
  }
}

function grade(state: PlayState, question: Question, value: string | null): PlayState {
  const right = value !== null && isRight(question, value);
  const recall: Recall = !right ? false : question.kind === "type" ? true : "recognized";
  return {
    ...state, right: state.right + Number(right), feedback: { right, ...question.reveal }, turn: state.turn + 1,
    recalls: question.itemId ? [...state.recalls, { itemId: question.itemId, recall }] : state.recalls,
  };
}

function playQuiz(state: PlayState, move: Move, now: number): PlayState {
  const sprint = state.game === "sprint";
  if (sprint && now >= state.startedAt + SPRINT_MS + GRACE_MS) return finish(state, state.startedAt + SPRINT_MS);
  if (sprint && move.type === "tick" && now >= state.startedAt + SPRINT_MS) return finish(state, state.startedAt + SPRINT_MS);
  const late = !sprint && now >= state.askedAt + TRIVIA_MS + (move.type === "tick" ? 0 : GRACE_MS);
  if (!state.question || (move.type !== "answer" && !late)) return state;
  const graded = grade(state, state.question, move.type === "answer" && !late ? move.value : null);
  const right = graded.right > state.right;
  const points = right ? 10 + speedBonus(now - state.askedAt) : 0;
  const next = { ...graded, score: state.score + points, askedAt: now, rightAt: right ? now : state.rightAt };
  const question = nextQuestion(next);
  return question ? { ...next, question } : finish(next, now);
}

function playBoard(state: PlayState, move: Move, now: number): PlayState {
  if (move.type === "step" && !state.question) {
    const question = wordQuestion(state.seed + move.steps * 101, state.turn, BOARD_KINDS[move.steps], 4);
    return { ...state, question, steps: move.steps, feedback: null, askedAt: now };
  }
  if (move.type !== "answer" || !state.question || !state.steps) return state;
  const graded = grade(state, state.question, move.value);
  const position = state.position + (graded.right > state.right ? state.steps : 0);
  const next = { ...graded, question: null, steps: null, position, score: position };
  return next.turn >= BOARD_TURNS ? finish(next, now) : next;
}

/** Card n belongs to pair floor(deck[n] / 2); even numbers are Portuguese. */
const deckOf = (seed: number) => shuffle(Array.from({ length: PAIRS * 2 }, (_, i) => i), seededRandom(seed));

function playPairs(state: PlayState, move: Move, now: number): PlayState {
  if (move.type !== "flip" || move.card >= PAIRS * 2 || move.card === state.open || state.matched.includes(move.card)) return state;
  if (state.open === null) return { ...state, open: move.card, missed: [] };
  const deck = deckOf(state.seed);
  const turn = state.turn + 1;
  if (deck[state.open] >> 1 !== deck[move.card] >> 1) return { ...state, turn, open: null, missed: [state.open, move.card] };
  const matched = [...state.matched, state.open, move.card];
  const next = { ...state, turn, matched, open: null, missed: [], right: state.right + 1 };
  // A perfect memory would need about six turns; each extra one costs four points.
  return matched.length === PAIRS * 2 ? finish({ ...next, score: Math.max(10, 100 - 4 * (turn - PAIRS)) }, now) : next;
}

/** Deterministic shuffled column order for right-side English tiles in Word Pairs. */
const rightOrderOf = (seed: number) => shuffle(Array.from({ length: WORD_PAIRS }, (_, i) => i), seededRandom(seed + 997));

/** Games started before the words were kept used the missions' words. */
const wordsOf = (state: PlayState): readonly PairWord[] => state.words ?? pickPairs(state.seed, WORD_PAIRS);

function playWordMatch(state: PlayState, move: Move, now: number): PlayState {
  if (move.type !== "pair" || move.left < 0 || move.left >= WORD_PAIRS || move.right < 0 || move.right >= WORD_PAIRS) return state;
  if (state.matched.includes(move.left)) return state;
  const rightOrder = rightOrderOf(state.seed);
  const target = rightOrder[move.right];
  if (state.matched.includes(target)) return state;
  const items = wordsOf(state);
  const turn = state.turn + 1;
  if (target !== move.left) {
    return {
      ...state, turn, missed: [move.left, move.right],
      feedback: { right: false, answer: items[move.left].phrase, en: "Not that match — try again." },
    };
  }
  const matched = [...state.matched, move.left];
  const item = items[move.left];
  const next: PlayState = {
    ...state, turn, matched, missed: [], right: state.right + 1,
    feedback: { right: true, answer: item.phrase, en: item.en },
  };
  return matched.length === WORD_PAIRS ? finish({ ...next, score: Math.max(10, 100 - 8 * (turn - WORD_PAIRS)) }, now) : next;
}

function playDominoes(state: PlayState, move: Move, now: number): PlayState {
  if (move.type !== "place" || move.tile < 0 || move.tile >= DOMINO_HAND || state.matched.includes(move.tile)) return state;
  const round = dominoRound(state.seed, DOMINO_HAND);
  const step = state.matched.length;
  const picked = round.hand[move.tile];
  const turn = state.turn + 1;
  if (picked.step !== step) {
    return {
      ...state, turn, missed: [move.tile],
      feedback: { right: false, answer: round.links[step].trigger, en: "That tile doesn't fit this slot yet." },
    };
  }
  const matched = [...state.matched, move.tile];
  const link = round.links[step];
  const next: PlayState = {
    ...state, turn, matched, missed: [], right: state.right + 1,
    feedback: { right: true, answer: link.speak, en: `${link.trigger} → ${link.form} (${link.note})` },
  };
  return matched.length === DOMINO_HAND ? finish({ ...next, score: Math.max(10, 100 - 12 * (turn - DOMINO_HAND)) }, now) : next;
}

export function markGuess(guess: string, word: string): Mark[] {
  const spare = [...word].filter((letter, i) => guess[i] !== letter);
  return [...guess].map((letter, i) => {
    if (word[i] === letter) return "hit";
    const at = spare.indexOf(letter);
    if (at < 0) return "miss";
    spare.splice(at, 1);
    return "near";
  });
}

function playWord(state: PlayState, move: Move, now: number): PlayState {
  if (move.type !== "guess") return state;
  const { item, letters } = hiddenWord(state.seed);
  const guess = normalize(move.word).replaceAll(" ", "");
  if (guess.length !== letters.length || !/^[a-z]+$/.test(guess) || state.tried.includes(guess)) return state;
  const tried = [...state.tried, guess];
  const won = guess === letters;
  const next = { ...state, tried, turn: tried.length };
  if (!won && tried.length < WORD_TRIES) return next;
  return finish({
    ...next, score: won ? 100 - 15 * (tried.length - 1) : 0, right: Number(won),
    recalls: [{ itemId: item.id, recall: won ? "recognized" : false }], feedback: { right: won, answer: item.phrase, en: item.en },
  }, now);
}

const letterMisses = (tried: readonly string[], text: string) => tried.filter((letter) => !normalize(text).includes(letter)).length;

function playHangman(state: PlayState, move: Move, now: number): PlayState {
  if (move.type !== "letter") return state;
  const letter = normalize(move.letter);
  if (!/^[a-z]$/.test(letter) || state.tried.includes(letter)) return state;
  const item = hiddenPhrase(state.seed);
  const tried = [...state.tried, letter];
  const misses = letterMisses(tried, item.label);
  const won = [...normalize(item.label).replaceAll(" ", "")].every((wanted) => tried.includes(wanted));
  const next = { ...state, tried, turn: tried.length };
  if (!won && misses < HANGMAN_MISSES) return next;
  return finish({
    ...next, score: won ? 100 - 10 * misses : 0, right: Number(won),
    recalls: [{ itemId: item.id, recall: won ? "recognized" : false }], feedback: { right: won, answer: item.phrase, en: item.en },
  }, now);
}

function playShadow(state: PlayState, move: Move, now: number): PlayState {
  // The turn check stops a recording sent twice from counting for the next line.
  if (move.type !== "speech" || move.turn !== state.turn) return state;
  const turn = state.turn + 1;
  const next = { ...state, turn, score: state.score + move.score, spokenMs: state.spokenMs + move.ms, right: state.right + Number(move.score >= 60) };
  return turn >= shadowLines(state.seed).length ? finish(next, now) : next;
}

/**
 * Tie-break time. Every sprint lasts 60 seconds, so there it's the time of the last right answer.
 * Speaking counts only the recordings, so listening first costs nothing.
 */
export function playMs(state: PlayState): number {
  if (state.game === "shadow") return state.spokenMs;
  const end = state.game === "sprint" ? (state.rightAt ?? state.finishedAt) : state.finishedAt;
  return (end ?? state.startedAt) - state.startedAt;
}

export function viewOf(state: PlayState, now: number): PlayView {
  const done = state.finishedAt !== null;
  const { game, seed, question } = state;
  const base: PlayView = {
    game, score: state.score, done, msLeft: null, progress: null, feedback: state.feedback, question: null, board: null, cards: null,
    missed: state.missed, wordPairs: null, dominoes: null, word: null, hangman: null, line: null,
  };
  if (question) base.question = { kind: question.kind, prompt: question.prompt, options: question.options, tiles: question.tiles };

  if (game === "sprint" && !done) base.msLeft = Math.max(0, state.startedAt + SPRINT_MS - now);
  if (game === "trivia") {
    base.progress = { at: Math.min(state.turn + 1, TRIVIA_TURNS), of: TRIVIA_TURNS };
    if (!done) base.msLeft = Math.max(0, state.askedAt + TRIVIA_MS - now);
  }
  if (game === "board") {
    base.progress = { at: Math.min(state.turn + 1, BOARD_TURNS), of: BOARD_TURNS };
    base.board = { position: state.position, length: BOARD_STOPS, choosing: !question && !done };
  }
  if (game === "pairs") {
    const items = pickPairs(seed, PAIRS);
    const up = new Set([...state.matched, ...state.missed, ...(state.open === null ? [] : [state.open])]);
    base.cards = deckOf(seed).map((card, i) => {
      const portuguese = card % 2 === 0;
      const item = items[card >> 1];
      return { text: up.has(i) ? (portuguese ? item.phrase : item.en) : null, lang: portuguese && up.has(i) ? "pt-PT" : "en", matched: state.matched.includes(i) };
    });
  }
  if (game === "word_match") {
    const items = wordsOf(state);
    const rightOrder = rightOrderOf(seed);
    base.progress = { at: state.matched.length, of: WORD_PAIRS };
    base.wordPairs = {
      left: items.map((item, i) => ({ text: item.phrase, matched: state.matched.includes(i) })),
      right: rightOrder.map((pairIndex) => ({ text: items[pairIndex].en, matched: state.matched.includes(pairIndex) })),
      missed: state.missed.length === 2 ? [state.missed[0], state.missed[1]] : null,
    };
  }
  if (game === "dominoes") {
    const round = dominoRound(seed, DOMINO_HAND);
    const placed = state.matched.map((idx) => round.hand[idx]);
    const nextStep = placed.length;
    base.progress = { at: nextStep, of: DOMINO_HAND };
    base.dominoes = {
      startPrompt: round.startPrompt,
      chain: placed.map(({ left, right }) => ({ left, right })),
      openPrompt: nextStep < DOMINO_HAND ? round.links[nextStep].trigger : null,
      hand: round.hand.map((tile, i) => ({ left: tile.left, right: tile.right, placed: state.matched.includes(i) })),
      missed: state.missed.length === 1 ? state.missed[0] : null,
    };
  }
  if (game === "word") {
    const { letters, clue } = hiddenWord(seed);
    base.word = { length: letters.length, tries: WORD_TRIES, clue, guesses: state.tried.map((guess) => ({ letters: guess, marks: markGuess(guess, letters) })) };
  }
  if (game === "hangman") {
    const item = hiddenPhrase(seed);
    const pattern = [...item.label].map((c) => (!/\p{L}/u.test(c) || done || state.tried.includes(normalize(c)) ? c : "_")).join("");
    base.hangman = { pattern, clue: item.en, used: state.tried, missesLeft: HANGMAN_MISSES - letterMisses(state.tried, item.label) };
  }
  if (game === "shadow") {
    const lines = shadowLines(seed);
    base.progress = { at: Math.min(state.turn + 1, lines.length), of: lines.length };
    if (!done) base.line = { text: lines[state.turn] };
  }
  return base;
}
