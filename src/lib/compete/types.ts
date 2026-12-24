/** Shared by the server and the browser. Nothing here holds an answer. */
export const GAMES = ["sprint", "trivia", "board", "pairs", "word_match", "dominoes", "word", "hangman", "shadow"] as const;
export type GameId = (typeof GAMES)[number];
export const DIFFICULTIES = ["starter", "steady", "sharp"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];
export const DIRECTIONS = ["both", "to_english", "to_portuguese"] as const;
export type MatchDirection = (typeof DIRECTIONS)[number];
/** 1 is practice, 2 is head to head, more is a group. */
export const SIZES = [1, 2, 4, 6, 8] as const;

export interface MatchSettings {
  difficulty: Difficulty;
  direction: MatchDirection;
}

export const GAME_INFO: Record<GameId, { title: string; type: string; how: string; directed: boolean }> = {
  sprint: { title: "Sprint", type: "Speed", how: "Answer as many as you can in 60 seconds. Quick answers earn a bonus.", directed: true },
  trivia: { title: "Life in Portugal", type: "Trivia", how: "Ten questions about daily life, each from a source you can open.", directed: false },
  board: { title: "Tram Line", type: "Board", how: "Eight turns. Pick 1, 2 or 3 stops: longer rides have harder questions, and a miss keeps you where you are.", directed: false },
  pairs: { title: "Pairs", type: "Cards", how: "Turn over two cards at a time and match the Portuguese to the English in as few turns as you can.", directed: false },
  word_match: { title: "Word Pairs", type: "Matching", how: "Connect eight Portuguese phrases to their English matches on one face-up board with as few misses as you can.", directed: false },
  dominoes: { title: "Dominoes", type: "Tiles", how: "Chain six European Portuguese grammar tiles in order—contractions, pronouns, verbs and agreement.", directed: false },
  word: { title: "Five Letters or So", type: "Word", how: "Find the hidden Portuguese word in six guesses.", directed: false },
  hangman: { title: "Hangman", type: "Word", how: "Guess the Portuguese one letter at a time. Seven misses and it's over.", directed: false },
  shadow: { title: "Say It Clearly", type: "Speaking", how: "Listen, then read four lines aloud. You're ranked on accuracy first, then time.", directed: false },
};
export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  starter: "Starter: pick from four", steady: "Steady: adds building sentences", sharp: "Sharp: more choices and typing",
};
export const DIRECTION_LABELS: Record<MatchDirection, string> = {
  both: "Both ways", to_english: "Portuguese to English", to_portuguese: "English to Portuguese",
};

/** Whether a match can ask the player to understand speech, which needs a voice from Portugal. */
export const hasListening = (game: GameId, direction: MatchDirection): boolean => game === "board" || (game === "sprint" && direction !== "to_portuguese");

/** What stays in a match when a player leaves the games: a result with no name or id, so the others' results still stand. */
export interface Leaver {
  rating: number;
  score: number;
  ms: number;
  finished: boolean;
  place: number | null;
}

export type Action =
  | { type: "answer"; value: string }
  | { type: "step"; steps: 1 | 2 | 3 }
  | { type: "flip"; card: number }
  | { type: "pair"; left: number; right: number }
  | { type: "place"; tile: number }
  | { type: "guess"; word: string }
  | { type: "letter"; letter: string }
  | { type: "tick" };

export interface QuestionView {
  kind: "meaning" | "portuguese" | "listen" | "type" | "unscramble" | "fact";
  prompt: string;
  options: { id: string; label: string }[];
  tiles: string[];
}
export interface Feedback {
  right: boolean;
  answer: string;
  en?: string;
  source?: { label: string; url: string };
}
export type Mark = "hit" | "near" | "miss";
export interface PlayView {
  game: GameId;
  score: number;
  done: boolean;
  /** Milliseconds left on the current clock, or null when there isn't one. */
  msLeft: number | null;
  progress: { at: number; of: number } | null;
  feedback: Feedback | null;
  question: QuestionView | null;
  board: { position: number; length: number; choosing: boolean } | null;
  /** Text only on cards that are face up. */
  cards: { text: string | null; lang: "pt-PT" | "en"; matched: boolean }[] | null;
  missed: number[];
  wordPairs: {
    left: { text: string; matched: boolean }[];
    right: { text: string; matched: boolean }[];
    missed: [number, number] | null;
  } | null;
  dominoes: {
    startPrompt: string;
    chain: { left: string; right: string }[];
    openPrompt: string | null;
    hand: { left: string; right: string; placed: boolean }[];
    missed: number | null;
  } | null;
  word: { length: number; tries: number; clue: string; guesses: { letters: string; marks: Mark[] }[] } | null;
  hangman: { pattern: string; clue: string; used: string[]; missesLeft: number } | null;
  line: { text: string } | null;
}

/** The only things players can say to each other. */
export const PHRASES = [
  { id: "luck", pt: "Boa sorte!", en: "Good luck!" },
  { id: "well_played", pt: "Bem jogado!", en: "Well played!" },
  { id: "congrats", pt: "Parabéns!", en: "Congratulations!" },
  { id: "thanks", pt: "Obrigado pelo jogo!", en: "Thanks for the game! (from a man)" },
  { id: "thanks_f", pt: "Obrigada pelo jogo!", en: "Thanks for the game! (from a woman)" },
  { id: "next_time", pt: "Até à próxima!", en: "Until next time!" },
] as const;
/** Only the sprint moves ratings and leagues, so a rating means one thing: quick recall. */
export const RANKED_GAME: GameId = "sprint";
