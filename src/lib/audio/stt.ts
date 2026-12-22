import "server-only";
import { azureConfig, azureRecognizer } from "./azure";
import { openAiRecognizer } from "./openai";
import { SpeechNotConfiguredError, type SpeechRecognizer } from "./types";

/** Azure first because it is the one that scores pronunciation for pt-PT. */
export function getRecognizer(): SpeechRecognizer {
  const azure = azureConfig();
  if (azure) return azureRecognizer(azure);
  if (process.env.OPENAI_API_KEY) return openAiRecognizer(process.env.OPENAI_API_KEY);
  throw new SpeechNotConfiguredError("Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION, or OPENAI_API_KEY");
}

export const isSpeechScored = (): boolean => azureConfig() !== null || Boolean(process.env.OPENAI_API_KEY);
