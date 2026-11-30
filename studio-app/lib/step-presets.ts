import { z } from 'zod';

/**
 * Πώς φαίνεται το «ΒΗΜΑ 01» πάνω στις σκηνές. Νέο preset: μία εγγραφή εδώ και το component του στο STEP_VIEWS (remotion/steps.tsx).
 * `height`: πόσο πιάνει σε px [16:9, 9:16], ώστε οι υπότιτλοι «Πάνω» να του αφήνουν χώρο.
 */
export const STEP_PRESETS = [
  { id: 'editorial-pill', name: 'Editorial Pill', description: 'Καθαρό badge στο χρώμα έμφασης.', height: [68, 80] },
  { id: 'progress-counter', name: 'Progress Counter', description: '«ΒΗΜΑ 1 / 5» με λεπτή μπάρα προόδου.', height: [112, 128] },
  { id: 'paper-tag', name: 'Paper Tag', description: 'Χάρτινη ετικέτα με σκιά.', height: [150, 172] },
  { id: 'bold-stamp', name: 'Bold Stamp', description: 'Μεγάλο νούμερο με ετικέτα δράσης. Ιδανικό για 9:16.', height: [128, 164] },
  { id: 'minimal-line', name: 'Minimal Line', description: 'Λεπτή γραμμή και κείμενο, χωρίς πλαίσιο.', height: [52, 60] },
] as const;
export type StepPresetId = (typeof STEP_PRESETS)[number]['id'];
/** Η αρχική εμφάνιση του badge κάθε video preset. Ισχύει και όπου δεν υπάρχει stepStyle, ώστε τα παλιά projects να μην αλλάζουν. */
export const CLASSIC = 'classic';

// presetId ελεύθερο: ένα άγνωστο id πέφτει στο classic και δεν κλειδώνει το project.
export const stepSchema = z.object({ presetId: z.string(), showStepLabel: z.boolean(), autoRenumber: z.boolean(), showStageTag: z.boolean() });
export type StepStyle = z.infer<typeof stepSchema>;

const BASE: StepStyle = { presetId: CLASSIC, showStepLabel: true, autoRenumber: true, showStageTag: false };
const style = (presetId: StepPresetId, showStageTag: boolean): StepStyle => ({ ...BASE, presetId, showStageTag });
/** Τα defaults κάθε video preset, για νέα projects. */
const DEFAULTS: Record<string, StepStyle> = {
  'recipe-editorial': style('editorial-pill', true), 'folklore-heritage': style('minimal-line', true), 'paper-cut': style('paper-tag', true),
  'travel-guide': style('progress-counter', false), 'product-ad': style('bold-stamp', true), 'dark-documentary': style('minimal-line', false), 'clay-miniature': style('progress-counter', true),
};
export const stepDefaults = (preset: string): StepStyle => ({ ...(DEFAULTS[preset] ?? BASE) });
export function stepStyle(sb: { stepStyle?: Partial<StepStyle> }): StepStyle {
  const s = { ...BASE, ...sb.stepStyle };
  return STEP_PRESETS.some((p) => p.id === s.presetId) ? s : { ...s, presetId: CLASSIC };
}
/** Αλλαγή video preset: ό,τι ήταν default ακολουθεί, ό,τι διάλεξες μένει. */
export function moveSteps(sb: { stepStyle?: Partial<StepStyle> }, from: string, to: string) {
  if (!sb.stepStyle) return undefined;
  const cur = stepStyle(sb), old = stepDefaults(from), next = stepDefaults(to);
  return { ...cur, presetId: cur.presetId === old.presetId ? next.presetId : cur.presetId, showStageTag: cur.presetId === old.presetId && cur.showStageTag === old.showStageTag ? next.showStageTag : cur.showStageTag };
}
