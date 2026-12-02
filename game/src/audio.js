// Tiny WebAudio sound effects for Seasons in Bloom: every sound is a few
// oscillators, generated live — the game ships no audio files.

let audioCtx = null;

function ensureContext() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  amp.gain.setValueAtTime(gain, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + dur + 0.02);
}

function noiseBurst(start, dur, gain = 0.06, freq = 1800) {
  const ctx = ensureContext();
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain, ctx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(ctx.currentTime + start);
}

const SOUNDS = {
  plant() { tone(320, 0, 0.12, 'triangle', 0.1); tone(480, 0.07, 0.12, 'triangle', 0.08); },
  water() { noiseBurst(0, 0.35, 0.07, 2400); noiseBurst(0.12, 0.3, 0.05, 1800); },
  harvest() { tone(660, 0, 0.1, 'sine', 0.11); tone(880, 0.08, 0.12, 'sine', 0.11); tone(1320, 0.16, 0.16, 'sine', 0.09); },
  coin() { tone(990, 0, 0.08, 'square', 0.05); tone(1480, 0.06, 0.14, 'square', 0.045); },
  compost() { noiseBurst(0, 0.2, 0.08, 500); tone(180, 0, 0.15, 'triangle', 0.07); },
  day() { tone(523, 0, 0.14, 'triangle', 0.09); tone(659, 0.12, 0.14, 'triangle', 0.09); tone(784, 0.24, 0.2, 'triangle', 0.09); },
  error() { tone(200, 0, 0.14, 'sawtooth', 0.05); },
  refill() { noiseBurst(0, 0.25, 0.06, 1200); tone(440, 0.1, 0.1, 'sine', 0.06); },
  festival() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.22, 'triangle', 0.1)); },
};

export function playSound(state, name) {
  if (state.muted) return;
  try {
    SOUNDS[name]?.();
  } catch {
    // Audio is a garnish; a blocked context must never break the garden.
  }
}
