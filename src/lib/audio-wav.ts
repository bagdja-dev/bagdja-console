/**
 * Rekaman / file audio apa pun yang bisa diputar browser (webm dari MediaRecorder, mp3, m4a, ogg, wav) → WAV PCM
 * 16-bit mono, format satu-satunya yang diterima aitools untuk voice conversion. Di-resample ke 22,05 kHz (rate model
 * OpenVoice) supaya unggahan kecil: 1 menit ≈ 2,6 MB.
 */

export const VC_SAMPLE_RATE = 22050;

export interface WavRecording {
  blob: Blob;
  durationSec: number;
}

/** Dekode, campur ke mono, resample, lalu tulis header WAV. Gagal = format tidak didukung browser. */
export async function toWav(
  source: Blob,
  sampleRate: number = VC_SAMPLE_RATE,
): Promise<WavRecording> {
  const AudioContextClass =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextClass) throw new Error("Browser tidak mendukung Web Audio");

  const context = new AudioContextClass();
  let decoded: AudioBuffer;
  try {
    decoded = await context.decodeAudioData(await source.arrayBuffer());
  } catch {
    throw new Error(
      "Audio tidak bisa dibaca browser; pakai wav, mp3, m4a, ogg atau webm",
    );
  } finally {
    void context.close();
  }

  const length = Math.max(1, Math.ceil(decoded.duration * sampleRate));
  const offline = new OfflineAudioContext(1, length, sampleRate);
  const node = offline.createBufferSource();
  node.buffer = decoded;
  node.connect(offline.destination);
  node.start();
  const rendered = await offline.startRendering();
  return {
    blob: encodeWav(rendered.getChannelData(0), sampleRate),
    durationSec: decoded.duration,
  };
}

/** Float -1..1 mono → WAV PCM 16-bit little-endian. */
export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);
  const writeText = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1)
      view.setUint8(offset + i, text.charCodeAt(i));
  };
  writeText(0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, dataBytes, true);
  for (let i = 0; i < samples.length; i += 1) {
    const value = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(
      44 + i * 2,
      value < 0 ? value * 0x8000 : value * 0x7fff,
      true,
    );
  }
  return new Blob([buffer], { type: "audio/wav" });
}
