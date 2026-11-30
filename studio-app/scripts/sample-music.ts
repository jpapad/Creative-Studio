// Φτιάχνει πρωτότυπο, ελεύθερο δικαιωμάτων ambient loop για δοκιμή: public/music/demo-ambient.mp3
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
const SR = 44100, LEN = 24, N = SR * LEN, out = new Float32Array(N);
const chords = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
// Ό,τι ξεχειλίζει από το τέλος γυρίζει στην αρχή, ώστε το loop να μην ακούγεται.
const note = (f: number, at: number, dur: number, amp: number, pluck: boolean) => { for (let i = 0; i < dur * SR; i++) { const t = i / SR, env = pluck ? Math.min(1, t / 0.008) * Math.exp(-t * 2.6) : Math.sin((Math.PI * t) / dur) ** 1.2; out[(Math.floor(at * SR) + i) % N] += amp * env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t) * Math.exp(-t)); } };
chords.forEach((c, k) => { c.forEach((m) => note(hz(m), k * 6, 9, 0.07, false)); note(hz(c[0] - 12), k * 6, 8, 0.1, false); [0, 2, 1, 3, 2, 1, 3, 2].forEach((x, j) => note(hz(c[x] + 12), k * 6 + j * 0.75, 2.5, 0.06, true)); });
let peak = 0; for (const x of out) peak = Math.max(peak, Math.abs(x));
const raw = Buffer.from(out.map((x) => (x / peak) * 0.8).buffer);
fs.mkdirSync('public/music', { recursive: true });
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', '-', '-b:a', '160k', 'public/music/demo-ambient.mp3'], { input: raw, maxBuffer: 1e9 });
if (r.status) throw new Error(String(r.stderr || r.error));
