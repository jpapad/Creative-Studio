// Φτιάχνει πρωτότυπα, ελεύθερα δικαιωμάτων ηχητικά εφέ: public/sfx/{chime,whoosh,paper-flip}.mp3
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
const SR = 44100;
// Σταθερός σπόρος: ίδιο αποτέλεσμα σε κάθε εκτέλεση.
let seed = 7; const noise = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 31) - 1;
const make = (sec: number, f: (t: number) => number) => Float32Array.from({ length: Math.round(sec * SR) }, (_, i) => f(i / SR));
const bell = (t: number, at: number, hz: number, a: number) => (t < at ? 0 : [[1, 1, 3], [2.01, 0.5, 4.5], [3.02, 0.22, 7], [4.2, 0.1, 10]].reduce((s, [m, g, d]) => s + g * Math.sin(2 * Math.PI * hz * m * (t - at)) * Math.exp(-d * (t - at)), 0) * a * Math.min(1, (t - at) / 0.004));
const chime = make(1.8, (t) => bell(t, 0, 880, 0.6) + bell(t, 0.11, 1108.7, 0.5) + bell(t, 0.22, 1318.5, 0.55));
// Θόρυβος μέσα από φίλτρο που ανεβαίνει και κατεβαίνει.
let lo = 0, band = 0;
const whoosh = make(0.85, (t) => { const p = t / 0.85, hz = 250 + 3200 * Math.sin(Math.PI * p) ** 2, f = 2 * Math.sin((Math.PI * hz) / SR); lo += f * band; band += f * (noise() - lo - 0.55 * band); return band * Math.sin(Math.PI * Math.min(1, p)) ** 2; });
let prev = 0;
const paper = make(0.5, (t) => { const n = noise(), hp = n - prev; prev = n; const burst = (at: number, d: number, a: number) => (t < at ? 0 : a * Math.min(1, (t - at) / 0.006) * Math.exp(-(t - at) / d)); const grain = 0.55 + 0.45 * Math.sin(2 * Math.PI * 43 * t + 5 * Math.sin(2 * Math.PI * 11 * t)); return hp * grain * (burst(0, 0.05, 0.5) + burst(0.12, 0.07, 1) + burst(0.27, 0.03, 0.6)); });
fs.mkdirSync('public/sfx', { recursive: true });
for (const [name, data] of [['chime', chime], ['whoosh', whoosh], ['paper-flip', paper]] as const) {
  const peak = data.reduce((m, x) => Math.max(m, Math.abs(x)), 0), n = data.length;
  const raw = Buffer.from(data.map((x, i) => (x / peak) * 0.7 * Math.min(1, (n - i) / (0.03 * SR))).buffer);
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-b:a', '128k', `public/sfx/${name}.mp3`], { input: raw, maxBuffer: 1e9 });
  if (r.status) throw new Error(String(r.stderr || r.error));
}
