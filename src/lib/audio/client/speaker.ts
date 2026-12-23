import { SPEECH_LOCALE, type SpeechRate } from "../types";

export type SpeakOutcome = "played" | "no_voice" | "failed";

/** A phrase takes a few seconds. If the browser never says it ended, stop waiting after this long. */
const MAX_PHRASE_MS = 20_000;
let speaking: SpeechSynthesisUtterance | null = null; // Chrome can drop an utterance, and its end event, if nothing holds it

let current: HTMLAudioElement | null = null;
const clips = new Map<string, string>();
const MAX_CLIPS = 60;
let serverHasVoice = true;
/** Goes up on every play or stop, so a clip that was still loading knows it has been replaced. */
let latest = 0;

export function stopSpeaking() {
  latest++;
  current?.pause();
  current = null;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

/** Server voice first. Without one, a device voice, but only if it is from Portugal. */
export async function speak(text: string, rate: SpeechRate = "normal"): Promise<SpeakOutcome> {
  return (await begin(text, rate)).outcome;
}

/** Waits until the phrase is over. "stopped" means something else played, or the learner moved on. */
export async function speakToEnd(text: string, rate: SpeechRate = "normal"): Promise<SpeakOutcome | "stopped"> {
  const { outcome, ended, request } = await begin(text, rate);
  if (outcome !== "played") return outcome;
  if (request !== latest) return "stopped";
  const finished = await Promise.race([ended, new Promise<boolean>((resolve) => setTimeout(() => resolve(true), MAX_PHRASE_MS))]);
  if (request !== latest) return "stopped";
  return finished ? "played" : "failed";
}

interface Playback {
  outcome: SpeakOutcome;
  /** True once the phrase was heard to the end, false if it broke off. */
  ended: Promise<boolean>;
  request: number;
}

async function begin(text: string, rate: SpeechRate): Promise<Playback> {
  stopSpeaking();
  const request = latest;
  let end: (heard: boolean) => void = () => undefined;
  const ended = new Promise<boolean>((resolve) => { end = resolve; });
  return { outcome: await play(text, rate, request, end), ended, request };
}

async function play(text: string, rate: SpeechRate, request: number, end: (heard: boolean) => void): Promise<SpeakOutcome> {
  const replaced = () => request !== latest;
  if (serverHasVoice) {
    try {
      const url = await clipUrl(text, rate);
      if (replaced()) return "played";
      if (url) {
        current = new Audio(url);
        current.onended = () => end(true);
        current.onpause = (event) => end((event.target as HTMLAudioElement).ended);
        current.onerror = () => end(false);
        await current.play();
        return "played";
      }
      serverHasVoice = false;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "played"; // replaced by a newer clip
      if (replaced()) return "played";
      return "failed";
    }
  }
  return speakOnDevice(text, rate, replaced, end);
}

/** Null means the server has no speech service configured. */
async function clipUrl(text: string, rate: SpeechRate): Promise<string | null> {
  const key = `${rate}:${text}`;
  const cached = clips.get(key);
  if (cached) return cached;
  const response = await fetch("/api/audio/speak", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, rate }),
  });
  if (response.status === 503) return null;
  if (!response.ok) throw new Error(`speak ${response.status}`);
  const url = URL.createObjectURL(await response.blob());
  clips.set(key, url);
  if (clips.size > MAX_CLIPS) {
    const [oldest, oldUrl] = clips.entries().next().value!;
    URL.revokeObjectURL(oldUrl);
    clips.delete(oldest);
  }
  return url;
}

async function portugalVoice(): Promise<SpeechSynthesisVoice | undefined> {
  const find = () => speechSynthesis.getVoices().find((voice) => voice.lang.replace("_", "-") === SPEECH_LOCALE);
  if (speechSynthesis.getVoices().length) return find();
  // Chrome loads its voice list late.
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 1000);
    speechSynthesis.addEventListener("voiceschanged", () => { clearTimeout(timer); resolve(); }, { once: true });
  });
  return find();
}

/** Whether Portuguese can be read aloud here, by the server or by a voice from Portugal on this device. */
export async function canSpeak(serverVoice: boolean): Promise<boolean> {
  return serverVoice || (typeof speechSynthesis !== "undefined" && Boolean(await portugalVoice()));
}

async function speakOnDevice(text: string, rate: SpeechRate, replaced: () => boolean, end: (heard: boolean) => void): Promise<SpeakOutcome> {
  if (typeof speechSynthesis === "undefined") return "no_voice";
  const voice = await portugalVoice();
  if (replaced()) return "played";
  if (!voice) return "no_voice";
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = SPEECH_LOCALE;
  utterance.rate = rate === "slow" ? 0.7 : 0.95;
  utterance.onend = () => end(true);
  utterance.onerror = () => end(false);
  speaking = utterance;
  speechSynthesis.speak(speaking);
  return "played";
}
