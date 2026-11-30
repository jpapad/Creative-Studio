import { FPS, sceneFrames, totalFrames } from './schema.ts';
import type { Storyboard } from './schema.ts';

export const DUCK_LEVEL = 0.12;
const ATTACK = 0.3, RELEASE = 0.7, BRIDGE = 1.2, FADE_IN = 0.8, FADE_OUT = 1.8;

/** Πότε ακούγεται φωνή, σε δευτερόλεπτα όλου του βίντεο. `hasAudio(i)`: υπάρχει όντως το mp3 στον δίσκο. */
export function voiceWindows(sb: Storyboard, hasAudio: (i: number) => boolean) {
  const out: [number, number][] = [];
  let at = 0;
  sb.scenes.forEach((s, i) => {
    if (s.audio && hasAudio(i)) {
      // Με χρόνους ElevenLabs πιάνουμε την ίδια την ομιλία και όχι τη σιωπή στις άκρες του mp3.
      const a = at / FPS + (s.audio.words[0]?.start ?? 0);
      const b = at / FPS + Math.min(s.audio.words.at(-1)?.end ?? s.audio.durationInSeconds, sceneFrames(s) / FPS);
      const prev = out.at(-1);
      // Μικρές παύσεις ανάμεσα σε σκηνές δεν ανεβάζουν τη μουσική (αποφυγή pumping).
      if (prev && a - prev[1] < BRIDGE) prev[1] = Math.max(prev[1], b); else out.push([a, b]);
    }
    at += sceneFrames(s);
  });
  return out;
}

/** Ένταση μουσικής ανά frame: κατεβαίνει λίγο πριν τη φωνή, ανεβαίνει ομαλά μετά. */
export function musicVolume(sb: Storyboard, volume: number, hasAudio: (i: number) => boolean, extraFrames = 0) {
  const windows = voiceWindows(sb, hasAudio);
  const low = Math.min(volume, DUCK_LEVEL);
  const total = (totalFrames(sb) + extraFrames) / FPS;
  const ramp = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
  return (frame: number) => {
    const t = frame / FPS;
    const duck = windows.reduce((d, [a, b]) => Math.max(d, t < a ? ramp((t - a + ATTACK) / ATTACK) : t <= b ? 1 : 1 - ramp((t - b) / RELEASE)), 0);
    const edges = ramp(t / FADE_IN) * ramp((total - t) / FADE_OUT);
    return (volume + (low - volume) * duck) * edges;
  };
}
