import "server-only";
import { z } from "zod";
import { SPEECH_PASS_SCORE } from "@/lib/standards";
import {
  NoSpeechError, SPEECH_LOCALE, SpeechServiceError,
  type SpeechAssessment, type SpeechRate, type SpeechRecognizer, type SpeechSynthesizer,
} from "./types";

const TIMEOUT_MS = 20_000;
const DEFAULT_VOICE = "pt-PT-RaquelNeural";

interface AzureConfig {
  key: string;
  region: string;
}

export function azureConfig(): AzureConfig | null {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) return null;
  // The region becomes part of a hostname, so only accept a plain region name.
  if (!/^[a-z0-9]+$/.test(region)) throw new Error("AZURE_SPEECH_REGION should look like “westeurope”.");
  return { key, region };
}

export function assertPortugalVoice(voice: string): string {
  if (!/^pt-PT-[A-Za-z:]+$/.test(voice)) {
    throw new Error(`Voice "${voice}" is not European Portuguese. Use a pt-PT voice such as ${DEFAULT_VOICE}.`);
  }
  return voice;
}

const escapeXml = (text: string) =>
  text.replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[c]!);

export function buildSsml(text: string, voice: string, rate: SpeechRate): string {
  const speed = rate === "slow" ? "-25%" : "0%";
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${SPEECH_LOCALE}"><voice name="${assertPortugalVoice(voice)}"><prosody rate="${speed}">${escapeXml(text)}</prosody></voice></speak>`;
}

export function azureSynthesizer({ key, region }: AzureConfig): SpeechSynthesizer {
  const voice = assertPortugalVoice(process.env.AZURE_SPEECH_VOICE ?? DEFAULT_VOICE);
  return {
    name: "azure",
    async synthesize(text, rate) {
      const response = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": key,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
          "User-Agent": "rumo",
        },
        body: buildSsml(text, voice, rate),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!response.ok) throw new SpeechServiceError(`Azure speech synthesis returned ${response.status}`);
      return { audio: await response.arrayBuffer(), contentType: "audio/mpeg" };
    },
  };
}

// Azure has shipped scores both directly on the object and nested under PronunciationAssessment.
const scores = z.object({ AccuracyScore: z.number().optional(), PronScore: z.number().optional(), ErrorType: z.string().optional() });
const responseSchema = z.object({
  RecognitionStatus: z.string(),
  DisplayText: z.string().optional(),
  NBest: z
    .array(
      scores.extend({
        Display: z.string().optional(),
        PronunciationAssessment: scores.optional(),
        Words: z.array(scores.extend({ Word: z.string(), PronunciationAssessment: scores.optional() })).optional(),
      }),
    )
    .optional(),
});

export function parseAssessment(raw: unknown): SpeechAssessment {
  const result = responseSchema.parse(raw);
  const best = result.NBest?.[0];
  if (result.RecognitionStatus !== "Success" || !best) throw new NoSpeechError(result.RecognitionStatus);
  const overall = best.PronunciationAssessment ?? best;
  const score = overall.PronScore ?? overall.AccuracyScore;
  if (score === undefined) throw new SpeechServiceError("Azure returned no pronunciation score");
  return {
    basis: "pronunciation",
    score: Math.round(score),
    transcript: best.Display ?? result.DisplayText ?? "",
    words: (best.Words ?? []).map((word) => {
      const detail = word.PronunciationAssessment ?? word;
      const error = detail.ErrorType ?? "None";
      return { word: word.Word, ok: error === "None" && (detail.AccuracyScore ?? 0) >= SPEECH_PASS_SCORE };
    }),
  };
}

export function azureRecognizer({ key, region }: AzureConfig): SpeechRecognizer {
  async function recognize(wav: ArrayBuffer, extraHeaders: Record<string, string>): Promise<unknown> {
    const url = `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${SPEECH_LOCALE}&format=detailed`;
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000",
        Accept: "application/json",
        ...extraHeaders,
      },
      body: wav,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new SpeechServiceError(`Azure speech recognition returned ${response.status}`);
    return response.json();
  }

  return {
    name: "azure",
    async transcribe(wav) {
      const result = responseSchema.parse(await recognize(wav, {}));
      const text = result.NBest?.[0]?.Display ?? result.DisplayText;
      if (result.RecognitionStatus !== "Success" || !text) throw new NoSpeechError(result.RecognitionStatus);
      return text;
    },
    async assess(wav, referenceText) {
      const settings = { ReferenceText: referenceText, GradingSystem: "HundredMark", Granularity: "Phoneme", Dimension: "Comprehensive", EnableMiscue: "True" };
      return parseAssessment(
        await recognize(wav, { "Pronunciation-Assessment": Buffer.from(JSON.stringify(settings), "utf8").toString("base64") }),
      );
    },
  };
}
