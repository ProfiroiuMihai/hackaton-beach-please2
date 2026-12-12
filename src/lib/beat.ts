"use client";

// A small house beat synthesised in the browser, so montages never carry the
// original clip audio (artist tracks). To use your own licensed track instead,
// drop it in /public and set NEXT_PUBLIC_BEAT_URL=/beat.mp3.

export const BPM = 124;
export const BEAT_S = 60 / BPM;

type Stop = () => void;

// Synchronous on purpose: iOS only allows audio started inside the tap handler.
export function playBeat(): Stop {
  const file = process.env.NEXT_PUBLIC_BEAT_URL;
  if (file) {
    const a = new Audio(file);
    a.loop = true;
    a.volume = 0.8;
    a.play().catch(() => {});
    return () => a.pause();
  }
  return synthBeat();
}

function synthBeat(): Stop {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  ctx.resume().catch(() => {});
  const master = ctx.createGain();
  master.gain.value = 0.7;
  master.connect(ctx.destination);

  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const ch = noise.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;

  const kick = (t: number) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.4);
  };
  const hat = (t: number, vol = 0.15) => {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 8000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    s.connect(f).connect(g).connect(master);
    s.start(t);
    s.stop(t + 0.06);
  };
  const clap = (t: number) => {
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 1500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    s.connect(f).connect(g).connect(master);
    s.start(t);
    s.stop(t + 0.2);
  };
  const notes = [55, 55, 65.4, 49];
  const bass = (t: number, bar: number) => {
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 400;
    const g = ctx.createGain();
    o.frequency.value = notes[bar % notes.length];
    g.gain.setValueAtTime(0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + BEAT_S * 0.45);
    o.connect(f).connect(g).connect(master);
    o.start(t);
    o.stop(t + BEAT_S * 0.5);
  };

  let step = 0;
  let next = ctx.currentTime + 0.05;
  const tick = () => {
    while (next < ctx.currentTime + 0.2) {
      const beat = step % 4;
      const bar = Math.floor(step / 4);
      kick(next);
      hat(next + BEAT_S / 2);
      if (beat % 2 === 1) clap(next);
      bass(next + BEAT_S / 2, Math.floor(bar / 2));
      next += BEAT_S;
      step++;
    }
  };
  const id = window.setInterval(tick, 50);
  tick();
  return () => {
    window.clearInterval(id);
    ctx.close().catch(() => {});
  };
}
