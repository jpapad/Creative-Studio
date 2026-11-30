import type { Preset, Scene, Storyboard, SubtitlePreset, SubtitleStyle } from './schema.ts';

type Source = Pick<Storyboard, 'accentColor' | 'subtitleStyle'>;
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Τα defaults κάθε preset. Δίνουν ακριβώς την εμφάνιση που ορίζει το JSON του. */
export function subtitleDefaults(preset: Preset, accent: string): SubtitleStyle {
  const { captions: c, colors } = preset;
  // Το highlight ακολουθεί το accent του project, εκτός αν το preset ορίζει άλλο χρώμα.
  const highlightColor = same(c.highlight, colors.accent) ? accent : same(c.highlight, c.color) ? c.karaoke ?? accent : c.highlight;
  return { position: 'bottom', fontSize: c.size[0], styleMode: c.mode === 'active' ? 'karaoke' : c.background ? 'box' : 'classic', textColor: c.color, highlightColor, presetId: null, fontFamily: null, fontWeight: null, uppercase: null, backgroundColor: null, strokeColor: null, borderRadius: null, animation: null, shadow: null, effect: null };
}

export const subtitleStyle = (sb: Source, preset: Preset): SubtitleStyle => ({ ...subtitleDefaults(preset, sb.accentColor), ...sb.subtitleStyle });

export function applySubtitlePreset(p: SubtitlePreset, accent: string): SubtitleStyle {
  const { id, name: _n, description: _d, builtin: _b, highlightColor, ...style } = p;
  return { ...style, presetId: id, highlightColor: highlightColor === 'accent' ? accent : highlightColor };
}
export const sameStyle = (a: SubtitleStyle, b: SubtitleStyle) => (Object.keys(b) as (keyof SubtitleStyle)[]).every((k) => same(String(a[k]), String(b[k])));
/** Το προτεινόμενο subtitle preset ενός video preset, ή undefined αν λείπει. */
export const suggestedSubtitle = (preset: Preset, subs: SubtitlePreset[]) => subs.find((s) => s.id === preset.defaultSubtitlePresetId);

/** Presets με σκούρο κείμενο σε χαρτί (paper-cut, clay): χωρίς box το προεπιλεγμένο κείμενο γίνεται λευκό, και αντίστροφα. */
export function legible(st: SubtitleStyle, preset: Preset): SubtitleStyle {
  const { background, color } = preset.captions;
  if (!background) return st;
  if (st.styleMode !== 'box' && same(st.textColor, color)) return { ...st, textColor: '#FFFFFF' };
  if (st.styleMode === 'box' && same(st.textColor, '#FFFFFF')) return { ...st, textColor: color };
  return st;
}

/** Νέο preset ή accent: ό,τι ήταν προεπιλογή ακολουθεί, ό,τι άλλαξες εσύ μένει. */
export function moveSubtitle(sb: Source, from: Preset, to: Preset, accent: string, subs: SubtitlePreset[] = []): SubtitleStyle {
  const cur = subtitleStyle(sb, from), old = subtitleDefaults(from, sb.accentColor), next = subtitleDefaults(to, accent);
  if (cur.presetId) {
    // Το προτεινόμενο του παλιού video preset, απείραχτο: ακολουθεί το προτεινόμενο του νέου. Ό,τι διάλεξες εσύ μένει.
    const own = suggestedSubtitle(from, subs), target = suggestedSubtitle(to, subs);
    if (from.id !== to.id && own && target && own.id === cur.presetId && sameStyle(cur, applySubtitlePreset(own, sb.accentColor))) return applySubtitlePreset(target, accent);
    return { ...cur, highlightColor: same(cur.highlightColor, sb.accentColor) ? accent : cur.highlightColor };
  }
  const moved = Object.fromEntries(Object.entries(cur).map(([k, v]) => {
    const key = k as keyof SubtitleStyle;
    return [k, String(v).toLowerCase() === String(old[key]).toLowerCase() ? next[key] : v];
  })) as SubtitleStyle;
  return from.id === to.id ? moved : legible(moved, to);
}

/** Το εφέ του preset (marker, tint, keyword) ισχύει μόνο στον δικό του τρόπο εμφάνισης. */
export const presetEffect = (st: SubtitleStyle, preset: Preset) => {
  if (st.effect) return st.effect === 'none' ? null : st.effect;
  const m = preset.captions.mode;
  return m !== 'plain' && m !== 'active' && st.styleMode === (preset.captions.background ? 'box' : 'classic') ? m : null;
};

/** Όπου υπάρχει κάρτα, οι υπότιτλοι πάνε κάτω ώστε να μην την καλύπτουν. */
export function captionPosition(st: SubtitleStyle, scene: Pick<Scene, 'listCard' | 'endCard'>, isTitle: boolean): SubtitleStyle['position'] {
  if (scene.listCard || scene.endCard || (isTitle && st.position === 'center')) return 'bottom';
  return st.position;
}
