import { encodeWav, MAX_SPEECH_SECONDS, WAV_RATE } from "../wav";

export interface Recording {
  wav: ArrayBuffer;
  playbackUrl: string;
}

/** Safari and the Mac app can take most of a second to deliver the first sound. Don't wait longer than this. */
const MAX_WARM_UP_MS = 2000;

/** Opens the microphone and records with whatever codec the browser has. Nothing leaves the device. */
export async function openMicrophone(): Promise<{ stop: () => Promise<Blob>; cancel: () => void }> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true } });
  const recorder = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  let heard: () => void = () => undefined;
  const soundArrived = new Promise<void>((resolve) => { heard = resolve; });
  recorder.ondataavailable = (event) => {
    chunks.push(event.data);
    if (event.data.size) heard();
  };
  const finished = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });
  const cancel = () => {
    if (recorder.state !== "inactive") recorder.stop();
    stream.getTracks().forEach((track) => track.stop());
  };
  recorder.start(100);
  // Learners start talking when the screen says it's recording, so that has to be true by then.
  await Promise.race([soundArrived, new Promise((resolve) => setTimeout(resolve, MAX_WARM_UP_MS))]);
  return {
    cancel,
    async stop() {
      cancel();
      await finished;
      return new Blob(chunks, { type: recorder.mimeType });
    },
  };
}

/** What to tell the learner when the microphone won't open. */
export const microphoneProblem = (error: unknown, instead = "skip speaking for now"): string =>
  error instanceof DOMException && error.name === "NotAllowedError"
    ? `The microphone is blocked. Allow it in your browser's site settings, or in System Settings if you use the Mac app. You can also ${instead}.`
    : `No microphone was found. Connect one, or ${instead}.`;

/** Records a short answer, then converts it to the WAV the server needs. */
export async function startRecording(onLimit: () => void): Promise<{ stop: () => Promise<Recording>; cancel: () => void }> {
  const microphone = await openMicrophone();
  const timer = window.setTimeout(onLimit, MAX_SPEECH_SECONDS * 1000);
  return {
    cancel() {
      window.clearTimeout(timer);
      microphone.cancel();
    },
    async stop() {
      window.clearTimeout(timer);
      const blob = await microphone.stop();
      return { wav: await toWav(await blob.arrayBuffer()), playbackUrl: URL.createObjectURL(blob) };
    },
  };
}

async function toWav(encoded: ArrayBuffer): Promise<ArrayBuffer> {
  const context = new AudioContext();
  try {
    const decoded = await context.decodeAudioData(encoded);
    const seconds = Math.min(decoded.duration, MAX_SPEECH_SECONDS);
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(seconds * WAV_RATE)), WAV_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    return encodeWav((await offline.startRendering()).getChannelData(0));
  } finally {
    void context.close();
  }
}
