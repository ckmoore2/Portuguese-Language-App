import "server-only";
import { azureConfig, azureSynthesizer } from "./azure";
import { SpeechNotConfiguredError, type SpeechSynthesizer } from "./types";

/** Add a provider by returning another SpeechSynthesizer here. It must be locked to pt-PT voices. */
export function getSynthesizer(): SpeechSynthesizer {
  const azure = azureConfig();
  if (azure) return azureSynthesizer(azure);
  throw new SpeechNotConfiguredError("Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION");
}

export const hasServerVoice = (): boolean => azureConfig() !== null;
