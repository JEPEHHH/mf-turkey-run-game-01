// Tiny WebAudio blips synthesised at run time: no audio files and no network.
// The context is created on the first user gesture, never at page load.
let ctx = null;
let muted = false;

function ensure() {
  if (muted) return null;
  if (ctx === null) {
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, endFreq, seconds, type, gain) {
  const audio = ensure();
  if (!audio) return;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  const t = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + seconds);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(amp).connect(audio.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.01);
}

export const sfx = {
  hop() { tone(300, 620, 0.14, 'triangle', 0.07); },
  corn() { tone(680, 1180, 0.12, 'square', 0.05); },
  dash() { tone(220, 900, 0.22, 'sawtooth', 0.06); },
  hurt() { tone(360, 90, 0.34, 'sawtooth', 0.12); },
  escape() {
    tone(480, 960, 0.16, 'triangle', 0.09);
    setTimeout(() => tone(720, 1400, 0.3, 'triangle', 0.09), 160);
  },
  caught() { tone(240, 60, 0.6, 'square', 0.11); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
