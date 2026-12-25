// Tiny procedural WebAudio: no audio files to download.
import { save } from './save.js';

let ac = null, master, sfxG, musG, noiseBuf;
const VOL = 0.7;

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.16; comp.connect(ac.destination); // big moments get loud without crackling
  master = ac.createGain(); master.gain.value = save.muted ? 0 : VOL; master.connect(comp);
  sfxG = ac.createGain(); sfxG.gain.value = 0.55; sfxG.connect(master);
  musG = ac.createGain(); musG.gain.value = 0.2; musG.connect(master);
  { // a short stone-hall echo behind every sound effect
    const n = (ac.sampleRate * 0.9) | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    const rv = ac.createConvolver(), wet = ac.createGain(); rv.buffer = b; wet.gain.value = 0.16; sfxG.connect(rv); rv.connect(wet); wet.connect(master);
  }
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setInterval(schedule, 25);
}
export function setMuted(m) { save.muted = m; if (master) master.gain.value = m ? 0 : VOL; }

function env(g, t, a, d, v) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
}
function tone(f, dur, type = 'square', vol = 0.2, f2 = 0, dest = sfxG, t = ac.currentTime) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  env(g, t, 0.005, dur, vol); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol = 0.2, freq = 2000, type = 'lowpass', dest = sfxG, t = ac.currentTime) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ac.createGain(); env(g, t, 0.003, dur, vol);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + 0.05);
}
const last = {};
function thr(k, ms) { const n = performance.now(); if (last[k] && n - last[k] < ms) return false; last[k] = n; return true; }

export const sfx = {
  shoot() { if (!ac || !thr('s', 75)) return; noise(0.035, 0.06, 3200, 'highpass'); tone(170, 0.04, 'square', 0.03, 90); },
  hit() { if (!ac || !thr('h', 50)) return; tone(300, 0.04, 'square', 0.035, 150); },
  kill() { if (!ac || !thr('k', 50)) return; noise(0.07, 0.1, 1100); tone(200, 0.07, 'triangle', 0.07, 60); },
  boom() { if (!ac || !thr('b', 90)) return; noise(0.35, 0.3, 600); tone(90, 0.3, 'sine', 0.3, 30); tone(52, 0.5, 'sine', 0.34, 24); noise(0.05, 0.16, 3600, 'highpass'); },
  streak(n) { if (!ac || n < 5 || !thr('st', 45)) return; tone(392 * Math.pow(2, [0, 2, 4, 7, 9][n % 5] / 12 + Math.min(2, Math.floor(n / 15) * 0.5)), 0.07, 'triangle', 0.05); }, // climbs with the kill streak
  tier(i) { if (!ac) return; const t = ac.currentTime; [0, 4, 7, 12, 16].slice(0, 3 + i).forEach((k, j) => { tone(440 * Math.pow(2, (k + i * 2) / 12), 0.16, 'square', 0.06, 0, sfxG, t + j * 0.055); }); tone(70, 0.4, 'sine', 0.3, 35); },
  finale() { if (!ac) return; const t = ac.currentTime; noise(0.5, 0.45, 900); tone(60, 1.3, 'sine', 0.5, 22); tone(180, 0.9, 'sawtooth', 0.12, 30); [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => tone(330 * Math.pow(2, n / 12), 0.5, 'triangle', 0.09, 0, sfxG, t + 0.25 + i * 0.07)); },
  quack() {
    if (!ac) return;
    const t = ac.currentTime;
    for (let i = 0; i < 2; i++) {
      const s = t + i * 0.13;
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(640, s); o.frequency.exponentialRampToValueAtTime(380, s + 0.11);
      f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 3;
      env(g, s, 0.01, 0.11, 0.55); o.connect(f); f.connect(g); g.connect(sfxG); o.start(s); o.stop(s + 0.16);
    }
  },
  level() { if (!ac) return; const t = ac.currentTime; [0, 4, 7, 12].forEach((n, i) => tone(523 * Math.pow(2, n / 12), 0.12, 'square', 0.08, 0, sfxG, t + i * 0.07)); },
  card() { if (!ac) return; tone(880, 0.06, 'triangle', 0.1, 1320); },
  tick() { if (!ac) return; tone(660, 0.03, 'triangle', 0.05); }, // menu focus move
  hurt() { if (!ac || !thr('u', 120)) return; tone(160, 0.15, 'sawtooth', 0.15, 70); noise(0.1, 0.12, 900); },
  dash() { if (!ac) return; noise(0.15, 0.12, 2500, 'bandpass'); },
  roar() { if (!ac) return; tone(110, 0.8, 'sawtooth', 0.25, 45); noise(0.7, 0.25, 500); },
  rage() { if (!ac) return; tone(80, 1.0, 'sawtooth', 0.3, 160); noise(0.9, 0.2, 700); [0, 3, 7].forEach((n, i) => tone(220 * Math.pow(2, n / 12), 0.4, 'square', 0.06, 0, sfxG, ac.currentTime + i * 0.08)); },
  infinite() { if (!ac) return; const t = ac.currentTime; for (let i = 0; i < 16; i++) tone(300 * Math.pow(1.12, i), 0.08, 'square', 0.06, 0, sfxG, t + i * 0.05); },
  chord() { if (!ac) return; const t = ac.currentTime; [82.4, 123.5, 164.8, 247].forEach((f, i) => { tone(f, 0.7, 'sawtooth', 0.09, f * 0.98, sfxG, t + i * 0.012); tone(f * 1.005, 0.7, 'square', 0.04, 0, sfxG, t + i * 0.012); }); noise(0.06, 0.12, 3000, 'highpass'); },
  riff() { if (!ac) return; const t = ac.currentTime; [[0, 0], [3, 0.12], [5, 0.24], [0, 0.42], [3, 0.54], [6, 0.66], [5, 0.74]].forEach(([n, d]) => { const f = 82.4 * Math.pow(2, n / 12); tone(f, 0.2, 'sawtooth', 0.12, 0, sfxG, t + d); tone(f * 1.5, 0.2, 'sawtooth', 0.07, 0, sfxG, t + d); }); },
  groove() { // ~4 s head-nod beat for the David C CD scene (132 bpm)
    if (!ac) return; const t0 = ac.currentTime, b = 60 / 132, bass = [0, 0, 7, 5, 3, 3, 10, 7, 0], mel = [12, 15, 19, 15, 17, 15, 12, 10];
    for (let i = 0; i < 9; i++) {
      const t = t0 + i * b;
      tone(120, 0.18, 'sine', 0.35, 40, sfxG, t);
      if (i % 2) noise(0.12, 0.14, 1800, 'bandpass', sfxG, t);
      noise(0.03, 0.05, 6000, 'highpass', sfxG, t + b / 2);
      tone(55 * Math.pow(2, bass[i] / 12), b * 0.9, 'sawtooth', 0.08, 0, sfxG, t);
      if (i < 8) for (let k = 0; k < 2; k++) tone(220 * Math.pow(2, mel[(i + k * 3) % 8] / 12), b * 0.4, 'triangle', 0.05, 0, sfxG, t + k * b / 2);
    }
  },
  punch() { if (!ac) return; noise(0.25, 0.45, 900); tone(140, 0.35, 'sine', 0.45, 35); tone(60, 0.5, 'square', 0.15, 30); },
  drum(big) { if (!ac) return; tone(big ? 70 : 95, big ? 0.35 : 0.18, 'sine', big ? 0.4 : 0.26, 40); noise(big ? 0.16 : 0.07, big ? 0.22 : 0.12, big ? 500 : 900); }, // Muckmaw's beat (bossmech.js)
  whoosh() { if (!ac) return; noise(0.22, 0.15, 1800, 'bandpass'); },
  smash() { if (!ac) return; noise(0.12, 0.15, 2500); tone(500, 0.06, 'triangle', 0.06, 250); },
  honk() { if (!ac) return; const t = ac.currentTime; [0, 0.22].forEach((d) => { tone(349, 0.18, 'square', 0.12, 0, sfxG, t + d); tone(440, 0.18, 'square', 0.1, 0, sfxG, t + d); }); },
  relic() { if (!ac || !thr('r', 60)) return; const t = ac.currentTime; [0, 7, 12, 16].forEach((n, i) => tone(660 * Math.pow(2, n / 12), 0.1, 'triangle', 0.09, 0, sfxG, t + i * 0.05)); },
  portal() { if (!ac) return; tone(110, 1.2, 'sawtooth', 0.15, 440); noise(1, 0.15, 1200, 'bandpass'); },
  skill() { if (!ac || !thr('ss', 120)) return; const t = ac.currentTime; [0, 7, 12, 19].forEach((n, i) => tone(784 * Math.pow(2, n / 12), 0.12, 'square', 0.07, 0, sfxG, t + i * 0.05)); },
  heart() { if (!ac) return; tone(660, 0.1, 'triangle', 0.1, 990); },
  grow() { if (!ac) return; const t = ac.currentTime; [0, 2, 4, 7, 9, 12].forEach((n, i) => tone(392 * Math.pow(2, n / 12), 0.18, 'triangle', 0.1, 0, sfxG, t + i * 0.09)); },
};

// ---------------- music: tiny step sequencer ----------------
const m2f = (m) => 440 * Math.pow(2, (m - 69) / 12);
const _ = null;
const TRACKS = {
  hub: {
    bpm: 100, root: 48, prog: [0, -3, 5, 7], bassType: 'triangle', bassVol: 0.22, leadType: 'triangle', leadVol: 0.09,
    bass: [0, _, _, 12, _, _, 7, _, 0, _, _, 12, _, 7, _, _],
    lead: [0, _, 4, _, 7, _, 4, _, 9, _, 7, _, 4, _, 2, _, 0, _, 4, _, 7, _, 12, _, 11, _, 7, _, 5, _, 4, _],
    drum: 'k...h...k.k.h...',
  },
  run: {
    bpm: 140, root: 45, prog: [0, -4, -2, -5], bassType: 'square', bassVol: 0.06, leadType: 'square', leadVol: 0.035,
    bass: [0, _, 0, 12, _, 0, 0, _, 0, _, 0, 12, _, 0, 10, _],
    lead: [0, _, 3, _, 7, _, 3, 5, _, 3, 0, _, -2, _, 0, _, -4, _, 0, _, 5, _, 3, 0, _, -4, _, _, -2, _, _, _,
      -2, _, 2, _, 7, _, 5, 2, _, -2, _, _, 0, _, 2, _, -1, _, _, _, 4, _, _, _, 7, _, 8, _, 11, _, 12, _],
    drum: 'x.h.s.hhx.h.s.h.',
  },
  boss: {
    bpm: 160, root: 38, prog: [0, 1, 0, -2], bassType: 'sawtooth', bassVol: 0.05, leadType: 'square', leadVol: 0.035,
    bass: [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 13, 0, 0, 12, 0, 0],
    lead: [12, _, _, 13, _, _, 12, _, 10, _, _, 8, _, 7, _, _, 12, _, _, 13, _, _, 15, _, 13, _, 12, _, 10, _, 8, _],
    drum: 'x.hsx.hsx.hsxshs',
  },
};
let track = null, step = 0, nextT = 0;
export function playMusic(name) { track = TRACKS[name] || null; step = 0; if (ac) nextT = ac.currentTime + 0.05; }
function schedule() {
  if (!ac || !track) return;
  const spb = 60 / track.bpm / 4;
  if (nextT < ac.currentTime - 0.2) nextT = ac.currentTime + 0.02;
  while (nextT < ac.currentTime + 0.12) { playStep(step, nextT); step++; nextT += spb; }
}
function playStep(st, t) {
  const tr = track, s = st % 16, bar = Math.floor(st / 16) % tr.prog.length;
  const r = tr.root + tr.prog[bar];
  const b = tr.bass[s];
  if (b !== null) tone(m2f(r + b), 0.16, tr.bassType, tr.bassVol, 0, musG, t);
  const l = tr.lead[st % tr.lead.length];
  if (l !== null) tone(m2f(tr.root + 24 + l), 0.14, tr.leadType, tr.leadVol, 0, musG, t);
  const d = tr.drum[s];
  if (d === 'k' || d === 'x') tone(150, 0.12, 'sine', 0.5, 40, musG, t);
  if (d === 's') noise(0.1, 0.22, 1800, 'bandpass', musG, t);
  if (d === 'h' || d === 'x') noise(0.03, 0.08, 7000, 'highpass', musG, t);
}
