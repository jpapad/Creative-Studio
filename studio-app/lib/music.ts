import { FPS, sceneFrames, totalFrames } from './schema.ts';
import type { Storyboard } from './schema.ts';

export const DUCK_LEVEL = 0.12;
const ATTACK = 0.3, RELEASE = 0.7, BRIDGE = 1.2, FADE_IN = 0.8, FADE_OUT = 1.8;

/** Πότε ακούγεται φωνή, σε δευτερόλεπτα όλου του βίντεο. `hasAudio(i)`: υπάρχει όντως το mp3 στον δίσκο. */
export function voiceWindows(sb: Storyboard, hasAudio: (i: number) => boolean, introFrames = 0) {
  const out: [number, number][] = [];
  let at = introFrames;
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

/** Ένταση μουσικής ανά frame: κατεβαίνει λίγο πριν τη φωνή, ανεβαίνει ομαλά μετά. Στο outro κάνει swell ως την κανονική ένταση. */
export function musicVolume(sb: Storyboard, volume: number, hasAudio: (i: number) => boolean, outroFrames = 0, introFrames = 0) {
  const windows = voiceWindows(sb, hasAudio, introFrames);
  const low = Math.min(volume, DUCK_LEVEL);
  const total = (introFrames + totalFrames(sb) + outroFrames) / FPS;
  const tail = outroFrames / FPS, last = windows.at(-1)?.[1];
  // Σε σύντομο outro μικραίνει το σβήσιμο, ώστε η μουσική να προλαβαίνει να φτάσει στην κανονική ένταση.
  const swell = tail ? Math.min(1.6, Math.max(RELEASE, tail * 0.45)) : RELEASE, fadeOut = tail ? Math.min(FADE_OUT, Math.max(0.5, tail * 0.35)) : FADE_OUT;
  const ramp = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
  return (frame: number) => {
    const t = frame / FPS;
    const duck = windows.reduce((d, [a, b]) => Math.max(d, t < a ? ramp((t - a + ATTACK) / ATTACK) : t <= b ? 1 : 1 - ramp((t - b) / (b === last ? swell : RELEASE))), 0);
    const edges = ramp(t / FADE_IN) * ramp((total - t) / fadeOut);
    return (volume + (low - volume) * duck) * edges;
  };
}
