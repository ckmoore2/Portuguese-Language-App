import "server-only";
import { z } from "zod";
import { compareWords } from "@/lib/language/ptpt";
import { NoSpeechError, SpeechServiceError, type SpeechRecognizer } from "./types";

/**
 * Transcription only, with no pronunciation score. OpenAI takes "pt" with no country code, so it
 * can't be told to expect Portugal specifically; the prompt nudges it. Prefer Azure for grading.
 *
 * The expected answer is never sent, because hinting at it would inflate the learner's score.
 */
export function openAiRecognizer(apiKey: string): SpeechRecognizer {
  async function transcribe(wav: ArrayBuffer): Promise<string> {
    const form = new FormData();
    form.append("file", new Blob([wav], { type: "audio/wav" }), "speech.wav");
    form.append("model", process.env.OPENAI_TRANSCRIBE_MODEL ?? "gpt-transcribe");
    form.append("languages[]", "pt");
    form.append("prompt", "Um aluno fala português europeu, de Portugal.");
    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new SpeechServiceError(`OpenAI transcription returned ${response.status}`);
    const { text } = z.object({ text: z.string() }).parse(await response.json());
    if (!text.trim()) throw new NoSpeechError("Empty transcript");
    return text;
  }

  return {
    name: "openai",
    transcribe,
    async assess(wav, referenceText) {
      const transcript = await transcribe(wav);
      return { basis: "recognition", transcript, ...compareWords(referenceText, transcript) };
    },
  };
}
