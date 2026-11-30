import { moveSteps } from './step-presets.ts';
import { moveSubtitle } from './subtitle.ts';
import type { Motion, Preset, Scene, Storyboard, SubtitlePreset } from './schema.ts';

/** Οι προηγούμενες τιμές των presets, ώστε παλιά projects να αλλάζουν καθαρά και όχι να μαζεύουν δύο στυλ. */
const LEGACY: Record<string, { style: string; accent: string; motions: string[] }> = {
  'clay-miniature': { style: "handmade clay miniature diorama, claymation, visible fingerprints in plasticine, tilt-shift macro lens, soft studio light, playful rounded forms", accent: '#e2654a', motions: ["zoom-in", "pan-left", "zoom-out", "pan-up"] },
  'dark-documentary': { style: "cinematic documentary still, low key lighting, deep shadows, desaturated teal and amber, volumetric haze, 35mm film grain", accent: '#b08d4f', motions: ["zoom-in", "drift", "zoom-in", "pan-left"] },
  'folklore-heritage': { style: "heritage documentary still, traditional Greek village life, handwoven textiles, ochre and madder red, candle and hearth light, aged film tones", accent: '#b5402a', motions: ["zoom-in", "pan-left", "drift", "pan-right"] },
  'paper-cut': { style: "layered paper cut illustration, handmade cardstock collage, visible paper fibers, soft drop shadows between layers, bold flat shapes", accent: '#d9573b', motions: ["drift", "zoom-in", "pan-up", "zoom-out"] },
  'product-ad': { style: "premium product photography, seamless studio backdrop, controlled softbox lighting, crisp reflections, minimal composition, negative space", accent: '#5ad1b0', motions: ["zoom-in", "zoom-out"] },
  'recipe-editorial': { style: "editorial food photography, soft natural window light, linen and stoneware, shallow depth of field, muted warm palette, fine grain", accent: '#c8873f', motions: ["zoom-in", "pan-right", "zoom-out", "drift"] },
  'travel-guide': { style: "travel magazine photography, golden hour, wide establishing composition, crisp detail, vivid natural color, sense of place", accent: '#f2b632', motions: ["pan-right", "zoom-in", "pan-left", "zoom-out"] },
};
/** Νεότερα styleSuffix που αντικαταστάθηκαν: αφαιρούνται από prompts που τα έχουν ήδη. */
const RETIRED = ['editorial Greek culinary photography, warm natural Mediterranean window light, rustic stoneware ceramics on aged wood and linen table, steam rising, appetizing macro texture, 50mm lens, shallow depth of field'];
// Όσα ορίζει το styleSuffix και το format. Άλλες σημαίες του χρήστη (--seed, --no, --sref…) μένουν.
const MANAGED = /\s*--(?:ar|aspect|v|version|stylize|s)\s+[\w.:]+|\s*--(?:style\s+raw|raw)\b/g;
const textOf = (p: Preset) => p.midjourney.styleSuffix.split(/\s--/)[0].trim();

/** «θέμα, <styleSuffix> --ar X», αφαιρώντας το στυλ οποιουδήποτε preset υπήρχε πριν. */
export function restyle(prompt: string, next: Preset, aspect: string, all: Preset[]) {
  let p = prompt.replace(MANAGED, ' ');
  for (const style of [...all.map(textOf), textOf(next), ...Object.values(LEGACY).map((l) => l.style), ...RETIRED]) p = p.split(style).join(' ');
  p = p.replace(/\s+/g, ' ').replace(/(\s*,\s*)+(?=,|--|$)/g, ' ').trim();
  const at = p.search(/(^|\s)--/);
  const subject = (at < 0 ? p : p.slice(0, at)).replace(/^[\s,]+|[\s,]+$/g, '');
  const extra = at < 0 ? '' : p.slice(at).trim();
  return [`${subject}${subject ? ', ' : ''}${next.midjourney.styleSuffix}`, `--ar ${aspect}`, extra].filter(Boolean).join(' ');
}

/** Σημαίες που έγραψε ο χρήστης (--seed, --no, --sref…), χωρίς όσες ορίζει το preset. */
export const ownFlags = (prompt: string) => { const p = ` ${prompt}`.replace(MANAGED, ' '), at = p.search(/\s--/); return at < 0 ? '' : p.slice(at).replace(/\s+/g, ' ').trim(); };

/** Αλλαγή χρώματος έμφασης, μαζί με το highlight των υποτίτλων όπου το ακολουθεί. */
export const withAccent = (sb: Storyboard, preset: Preset, accentColor: string): Storyboard => ({ ...sb, accentColor, subtitleStyle: moveSubtitle(sb, preset, preset, accentColor) });

/** Κανόνας preset: στο product-ad η τελευταία σκηνή έχει πάντα EndCard με CTA. */
export function enforceRules(sb: Storyboard, preset: Preset): Storyboard {
  const last = sb.scenes.length - 1;
  const scenes = sb.scenes.map((s, i): Scene => {
    if (!preset.rules.requireEndCard || i !== last) return s.endCard?.auto ? { ...s, endCard: null } : s;
    if (s.endCard?.auto) return { ...s, endCard: { ...s.endCard, headline: sb.title } };
    if (!s.endCard) return { ...s, endCard: { headline: sb.title, subline: '', cta: preset.rules.defaultCta, auto: true } };
    return s;
  });
  return { ...sb, scenes };
}

/** Αλλαγή preset: prompts, accent, κίνηση κάμερας και κανόνες. Ό,τι άλλαξες με το χέρι διατηρείται. */
export function applyPreset(sb: Storyboard, next: Preset, all: Preset[], subs: SubtitlePreset[] = []): Storyboard {
  const prev = all.find((p) => p.id === sb.preset)!;
  const legacy = LEGACY[prev.id];
  const accent = sb.accentColor.toLowerCase();
  const keepAccent = accent !== prev.colors.accent.toLowerCase() && accent !== legacy.accent.toLowerCase();
  const at = (seq: readonly string[], i: number) => seq[i % seq.length];
  // Οι κινήσεις είναι «προεπιλογή» μόνο αν όλες ακολουθούν την ακολουθία του preset.
  const follows = (seq: readonly string[]) => sb.scenes.every((s, i) => s.motion === at(seq, i));
  const ownMotion = ![prev.motion.sequence, legacy.motions].some(follows);
  return enforceRules({
    ...sb, preset: next.id, accentColor: keepAccent ? sb.accentColor : next.colors.accent,
    subtitleStyle: moveSubtitle(sb, prev, next, keepAccent ? sb.accentColor : next.colors.accent, subs),
    stepStyle: moveSteps(sb, prev.id, next.id),
    scenes: sb.scenes.map((s, i) => ({
      ...s,
      motion: ownMotion ? s.motion : (at(next.motion.sequence, i) as Motion),
      listCard: s.listCard && s.listCard.title === prev.card.listTitle && !s.listCard.items.length && !sb.ingredients.length ? { ...s.listCard, title: next.card.listTitle } : s.listCard,
      midjourneyPrompt: s.midjourneyPrompt.trim() ? restyle(s.midjourneyPrompt, next, sb.aspectRatio, all) : '',
    })),
  }, next);
}
