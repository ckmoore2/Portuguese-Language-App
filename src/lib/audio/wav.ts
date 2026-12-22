/** 16 kHz, mono, 16-bit PCM: the one WAV format Azure's short-audio endpoint accepts. */
export const WAV_RATE = 16_000;
export const MAX_SPEECH_SECONDS = 25;
const HEADER_BYTES = 44;
export const MAX_WAV_BYTES = HEADER_BYTES + WAV_RATE * 2 * (MAX_SPEECH_SECONDS + 1);

export function encodeWav(samples: Float32Array): ArrayBuffer {
  const buffer = new ArrayBuffer(HEADER_BYTES + samples.length * 2);
  const view = new DataView(buffer);
  const ascii = (offset: number, text: string) => [...text].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  ascii(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, WAV_RATE, true);
  view.setUint32(28, WAV_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, i) => {
    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(HEADER_BYTES + i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  });
  return buffer;
}

export function isSupportedWav(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength <= HEADER_BYTES || buffer.byteLength > MAX_WAV_BYTES) return false;
  const view = new DataView(buffer);
  const tag = (offset: number) => String.fromCharCode(...new Uint8Array(buffer, offset, 4));
  return (
    tag(0) === "RIFF" && tag(8) === "WAVE" &&
    view.getUint16(20, true) === 1 && view.getUint16(22, true) === 1 &&
    view.getUint32(24, true) === WAV_RATE && view.getUint16(34, true) === 16
  );
}
