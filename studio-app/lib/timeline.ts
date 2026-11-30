import type { Brand } from './brand.ts';
import { introMeta } from './bumper-catalog.ts';
import { resolveIntro, resolveOutro, type IntroConfig, type OutroConfig } from './bumpers.ts';
import { FPS, sceneFrames, totalFrames, type Storyboard } from './schema.ts';

export type Timeline = { intro: IntroConfig; outro: OutroConfig; introFrames: number; overlayFrames: number; body: number; outroFrames: number; total: number };
/** Πού ξεκινά τι: intro, σκηνές, outro. Η μοναδική πηγή για preview, render και μουσική. */
export function timeline(sb: Storyboard, brand?: Brand | null): Timeline {
  const intro = resolveIntro(sb, brand), outro = resolveOutro(sb, brand);
  const n = Math.round(intro.durationSeconds * FPS), overlay = !!introMeta(intro.template).overlay;
  const introFrames = intro.enabled && !overlay ? n : 0, body = totalFrames(sb);
  const outroFrames = outro.enabled ? Math.round(outro.durationSeconds * FPS) : 0;
  return { intro, outro, introFrames, overlayFrames: intro.enabled && overlay ? Math.min(n, sceneFrames(sb.scenes[0])) : 0, body, outroFrames, total: introFrames + body + outroFrames };
}
