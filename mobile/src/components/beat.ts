import { createAudioPlayer, setAudioModeAsync } from "expo-audio";
import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

// The same small house beat as the web app's src/lib/beat.ts (kick, hats, clap, bass at 124 BPM),
// so montages never carry the original clip audio. The web makes it live with Web Audio; the
// phone renders 8 bars into a WAV once and loops it.

export const BPM = 124;
export const BEAT_S = 60 / BPM;

const RATE = 22050;
const BARS = 8; // the bass line repeats every 8 bars
const NOTES = [55, 55, 65.4, 49];

function render(): Float32Array {
  const total = Math.round(BARS * 4 * BEAT_S * RATE);
  const out = new Float32Array(total);
  // Adds one sound starting at `t` seconds; tails past the end wrap to the start so the loop is seamless.
  const add = (t: number, dur: number, sample: (i: number, s: number) => number) => {
    const start = Math.round(t * RATE);
    const n = Math.round(dur * RATE);
    for (let i = 0; i < n; i++) out[(start + i) % total] += sample(i, i / RATE);
  };
  const decay = (g0: number, g1: number, s: number, len: number) => g0 * Math.pow(g1 / g0, Math.min(1, s / len));
  const noise = () => Math.random() * 2 - 1;

  const kick = (t: number) => {
    let phase = 0;
    add(t, 0.4, (_, s) => {
      const f = s < 0.12 ? 150 * Math.pow(45 / 150, s / 0.12) : 45;
      phase += (2 * Math.PI * f) / RATE;
      return Math.sin(phase) * decay(1, 0.001, s, 0.35);
    });
  };
  // One-pole high-pass on noise, like the web's 8 kHz filter.
  const hat = (t: number, vol = 0.15) => {
    const a = 1 / (1 + 2 * Math.PI * (Math.min(8000, RATE / 2.2) / RATE));
    let x0 = 0;
    let y = 0;
    add(t, 0.06, (_, s) => {
      const x = noise();
      y = a * (y + x - x0);
      x0 = x;
      return y * decay(vol, 0.001, s, 0.05);
    });
  };
  // Band around 1.5 kHz: high-pass then low-pass.
  const clap = (t: number) => {
    const hp = 1 / (1 + 2 * Math.PI * (1000 / RATE));
    const lp = (2 * Math.PI * 2200) / RATE / (1 + (2 * Math.PI * 2200) / RATE);
    let x0 = 0;
    let h = 0;
    let l = 0;
    add(t, 0.2, (_, s) => {
      const x = noise();
      h = hp * (h + x - x0);
      x0 = x;
      l += lp * (h - l);
      return l * 2 * decay(0.5, 0.001, s, 0.18);
    });
  };
  const bass = (t: number, bar: number) => {
    const f = NOTES[bar % NOTES.length];
    const lp = (2 * Math.PI * 400) / RATE / (1 + (2 * Math.PI * 400) / RATE);
    let l = 0;
    add(t, BEAT_S * 0.5, (i, s) => {
      const saw = 2 * ((i * f) / RATE - Math.floor(0.5 + (i * f) / RATE));
      l += lp * (saw - l);
      return l * decay(0.25, 0.001, s, BEAT_S * 0.45);
    });
  };

  for (let step = 0; step < BARS * 4; step++) {
    const t = step * BEAT_S;
    const beat = step % 4;
    const bar = Math.floor(step / 4);
    kick(t);
    hat(t + BEAT_S / 2);
    if (beat % 2 === 1) clap(t);
    bass(t + BEAT_S / 2, Math.floor(bar / 2));
  }
  return out;
}

function wav(samples: Float32Array): Uint8Array {
  const bytes = new Uint8Array(44 + samples.length * 2);
  const v = new DataView(bytes.buffer);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i] * 0.7)) * 0x7fff, true);
  return bytes;
}

let source: string | null = null;

// Where the rendered loop lives: a cached file on the phone, a blob URL on the web.
function beatSource() {
  if (source) return source;
  const bytes = wav(render());
  if (Platform.OS === "web") {
    source = URL.createObjectURL(new Blob([bytes.buffer as ArrayBuffer], { type: "audio/wav" }));
  } else {
    const file = new File(Paths.cache, `beat-${BPM}.wav`);
    if (!file.exists) file.writeSync(bytes);
    source = file.uri;
  }
  return source;
}

type Stop = () => void;

// Starts the loop; returns a function that stops it. A licensed track can replace it via EXPO_PUBLIC_BEAT_URL.
export function playBeat(): Stop {
  setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  let player: ReturnType<typeof createAudioPlayer> | null = null;
  try {
    player = createAudioPlayer({ uri: process.env.EXPO_PUBLIC_BEAT_URL || beatSource() });
    player.loop = true;
    player.volume = 0.8;
    player.play();
  } catch {
    // no audio on this device: the montage still plays, silent
  }
  return () => {
    try {
      player?.pause();
      player?.remove();
    } catch {}
    player = null;
  };
}
