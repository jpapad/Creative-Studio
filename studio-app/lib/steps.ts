import { pad, type Scene, type Storyboard } from './schema.ts';
import { CLASSIC, STEP_PRESETS, stepStyle } from './step-presets.ts';

// «ΒΗΜΑ 01», «Βήμα 2 / 5», «STEP 3: Ψήσιμο». Τόποι, χρονολογίες και «ΝΕΟ» δεν είναι βήματα.
const STEP = /^\s*(β[ηή]μα|step)\s*(\d{1,3})(\s*\/\s*\d{1,3})?\s*(.*)$/iu;
export const isStep = (s: Pick<Scene, 'topBadge'>) => STEP.test(s.topBadge ?? '');

/** Νέα αρίθμηση στη σειρά των σκηνών, κρατώντας τη μορφή που έχει κάθε badge. Χωρίς αλλαγές επιστρέφει το ίδιο αντικείμενο. */
export function renumberSteps<T extends Pick<Storyboard, 'scenes'>>(sb: T): T {
  const total = sb.scenes.filter(isStep).length;
  // Σε «10» δεν φαίνεται η μορφή: κοιτάμε αν κάποιο άλλο βήμα γράφεται «01».
  const padded = sb.scenes.some((s) => STEP.exec(s.topBadge ?? '')?.[2][0] === '0');
  let n = 0, changed = false;
  const scenes = sb.scenes.map((s) => {
    const m = STEP.exec(s.topBadge ?? '');
    if (!m) return s;
    n++;
    const at = s.topBadge!.indexOf(m[2]), end = at + m[2].length + (m[3]?.length ?? 0);
    const topBadge = s.topBadge!.slice(0, at) + (m[2].length > 1 && (m[2][0] === '0' || padded) ? pad(n) : String(n)) + (m[3] ? m[3].replace(/\d+/, String(total)) : '') + s.topBadge!.slice(end);
    if (topBadge === s.topBadge) return s;
    changed = true;
    return { ...s, topBadge };
  });
  return changed ? { ...sb, scenes } : sb;
}
/** Μόνο αν το project έχει ενεργή την αυτόματη αρίθμηση. */
export const autoNumber = <T extends Pick<Storyboard, 'scenes' | 'stepStyle'>>(sb: T): T => (stepStyle(sb).autoRenumber ? renumberSteps(sb) : sb);

/** Κάνει μια σκηνή βήμα, ή το αντίστροφο. */
export function setStep(sb: Storyboard, id: string, on: boolean): Storyboard {
  const i = sb.scenes.findIndex((s) => s.id === id);
  const n = sb.scenes.slice(0, i).filter(isStep).length + 1;
  return autoNumber({ ...sb, scenes: sb.scenes.map((s, j) => (j === i ? { ...s, topBadge: on ? `ΒΗΜΑ ${pad(n)}` : null } : s)) });
}

/** 1–2 λέξεις, ή null. Για απαντήσεις του Claude: ό,τι δεν είναι σύντομη ετικέτα πετιέται. */
export function cleanTag(s: string | null | undefined) {
  const t = (s ?? '').replace(/[*"«».,:;!]/g, ' ').replace(/\s+/g, ' ').trim();
  return t && t.length <= 24 && t.split(' ').length <= 2 ? t.charAt(0).toUpperCase() + t.slice(1) : null;
}

export type StepInfo = { word: string; n: number; total: number; tag: string };
/** Ό,τι δείχνει το badge. Με αυτόματη αρίθμηση μετρά η θέση, αλλιώς ο αριθμός που έγραψες. */
export function stepInfo(sb: Pick<Storyboard, 'scenes' | 'stepStyle'>, index: number): StepInfo | null {
  const m = STEP.exec(sb.scenes[index]?.topBadge ?? '');
  if (!m) return null;
  const auto = stepStyle(sb).autoRenumber, steps = sb.scenes.map((s) => STEP.exec(s.topBadge ?? '')).filter((x) => !!x);
  const n = auto ? sb.scenes.slice(0, index + 1).filter(isStep).length : Number(m[2]);
  const tag = (sb.scenes[index].stageTag ?? '').trim() || m[4].replace(/^[\s:·.,–—-]+/, '').trim();
  return { word: m[1].toLocaleUpperCase('el'), n, total: auto ? steps.length : Math.max(steps.length, ...steps.map((x) => Number(x[2]))), tag };
}

/** Χώρος που κρατούν οι υπότιτλοι «Πάνω» για το badge. */
export function badgeSpace(sb: Pick<Storyboard, 'scenes' | 'stepStyle'>, index: number, portrait: boolean) {
  const scene = sb.scenes[index], st = stepStyle(sb), info = stepInfo(sb, index);
  if (!scene?.topBadge) return 0;
  if (info && !st.showStepLabel && !(st.showStageTag && info.tag)) return 0;
  const p = info && STEP_PRESETS.find((x) => x.id === st.presetId);
  return p && st.presetId !== CLASSIC ? p.height[portrait ? 1 : 0] + 40 : 130;
}
