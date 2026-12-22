/** Portugal only. A bare "pt" lets some speech services fall back to Brazilian Portuguese. */
export const SPEECH_LOCALE = "pt-PT";
export type SpeechRate = "normal" | "slow";

export interface SpeechSynthesizer {
  readonly name: string;
  synthesize(text: string, rate: SpeechRate): Promise<{ audio: ArrayBuffer; contentType: string }>;
}

export interface WordScore {
  word: string;
  ok: boolean;
}

/**
 * pronunciation: the service scored how the sounds were made.
 * recognition:   the service only wrote down what it heard, so the score is "was I understood?".
 */
export interface SpeechAssessment {
  basis: "pronunciation" | "recognition";
  score: number;
  transcript: string;
  words: WordScore[];
}

export interface SpeechRecognizer {
  readonly name: string;
  /** What was said, with no hint of the expected answer. */
  transcribe(wav: ArrayBuffer): Promise<string>;
  /** How well a known text was read aloud. */
  assess(wav: ArrayBuffer, referenceText: string): Promise<SpeechAssessment>;
}

export class SpeechNotConfiguredError extends Error {}
export class SpeechServiceError extends Error {}
/** The service worked but heard nothing it could use. */
export class NoSpeechError extends Error {}
