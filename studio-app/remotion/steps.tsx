import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { pad, type Storyboard } from '../lib/schema';
import { stepStyle, type StepPresetId } from '../lib/step-presets';
import { stepInfo } from '../lib/steps';
import { fit } from './bumper-parts';
import { PAPER_SHADOW, TopBadge } from './cards';
import { clamp, fam, on, PAPER, rgba, useEnter, type Theme } from './theme';

/** label: «ΒΗΜΑ» και αριθμός ορατά. tag: '' όταν είναι κλειστό ή λείπει. */
type Props = { word: string; n: number; total: number; label: boolean; tag: string; theme: Theme };
type View = React.FC<Props>;
const upper = (s: string) => s.toLocaleUpperCase('el');
/** Πλάτος που δεν ξεπερνά ποτέ το κάδρο, ούτε φτάνει στο watermark. */
const room = (t: Theme) => (t.portrait ? 920 : 1300);
const bodyFit = (theme: Theme, text: string, width: number, max: number) => fit(text.replace(/\s+/g, ' '), theme.preset.fonts.body, width, max, 1);

const EditorialPill: View = ({ word, n, label, tag, theme }) => {
  const { preset: { colors, fonts }, accent, portrait } = theme, f = portrait ? 38 : 32, pd = `${f * 0.5}px ${f * 1.05}px`;
  const text: React.CSSProperties = { fontFamily: fam(fonts.body), fontSize: f, fontWeight: 700, lineHeight: 1.1, whiteSpace: 'nowrap' };
  return <div style={{ display: 'inline-flex', alignItems: 'stretch', overflow: 'hidden', borderRadius: 99, boxShadow: '0 6px 22px rgba(0,0,0,.28)' }}>
    {label && <span style={{ ...text, padding: pd, background: accent, color: on(accent), letterSpacing: '.06em' }}>{word} {pad(n)}</span>}
    {tag && <span style={{ ...text, padding: pd, background: colors.card, color: colors.cardText, fontWeight: 600, fontSize: bodyFit(theme, tag, room(theme) - 420, f), display: 'flex', alignItems: 'center' }}>{tag}</span>}
  </div>;
};

const ProgressCounter: View = ({ word, n, total, label, tag, theme }) => {
  const frame = useCurrentFrame(), { preset: { colors, fonts }, accent, portrait } = theme, f = portrait ? 40 : 34, w = portrait ? 480 : 420;
  const p = interpolate(frame, [8, 30], [(n - 1) / total, Math.min(1, n / total)], clamp);
  return <div style={{ display: 'inline-block', boxSizing: 'border-box', minWidth: label ? w : undefined, background: rgba(colors.scrim, 0.8), color: '#fff', padding: `${f * 0.5}px ${f * 0.8}px ${f * 0.6}px`, borderRadius: Math.min(20, Math.max(6, theme.preset.card.radius)), fontFamily: fam(fonts.body), fontSize: f, lineHeight: 1.15, whiteSpace: 'nowrap' }}>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: f * 0.6, fontVariantNumeric: 'lining-nums tabular-nums' }}>
      {label && <span style={{ fontWeight: 700 }}>{word} {n} / {total}</span>}
      {tag && <span style={{ marginLeft: label ? 'auto' : undefined, fontWeight: 500, color: 'rgba(255,255,255,.86)', fontSize: bodyFit(theme, tag, room(theme) - 480, f * 0.88) }}>{tag}</span>}
    </div>
    {label && <div style={{ height: 8, marginTop: f * 0.42, borderRadius: 4, background: 'rgba(255,255,255,.24)', overflow: 'hidden' }}><div style={{ height: '100%', width: `${p * 100}%`, background: accent, borderRadius: 4 }} /></div>}
  </div>;
};

const PaperTag: View = ({ word, n, label, tag, theme }) => {
  const { preset: { colors, fonts }, accent, portrait } = theme, f = portrait ? 46 : 40, font = fonts.display;
  const paper: React.CSSProperties = { backgroundColor: '#FAF6F0', backgroundImage: PAPER, backgroundBlendMode: 'soft-light', color: '#1C1917', boxShadow: PAPER_SHADOW, borderRadius: 4, fontFamily: fam(font), lineHeight: 1.1, whiteSpace: 'nowrap' };
  const hole = <span style={{ flex: 'none', width: f * 0.5, height: f * 0.5, borderRadius: 99, background: colors.scrim, boxShadow: `0 0 0 5px ${accent}, inset 0 3px 5px rgba(0,0,0,.6)` }} />;
  return <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', transform: 'rotate(-1.5deg)', transformOrigin: 'left center' }}>
    {label && <div style={{ ...paper, display: 'flex', alignItems: 'center', gap: f * 0.6, padding: `${f * 0.4}px ${f * 0.85}px ${f * 0.4}px ${f * 0.6}px`, fontSize: f, fontWeight: fonts.displayWeight, position: 'relative', zIndex: 1 }}>{hole}<span>{word} {pad(n)}</span></div>}
    {tag && <div style={{ ...paper, ...(label ? { backgroundColor: accent, color: on(accent), marginLeft: f * 1.2, marginTop: 8, transform: 'rotate(2deg)' } : {}), display: 'flex', alignItems: 'center', gap: f * 0.5, fontSize: fit(tag.replace(/\s+/g, ' '), font, room(theme) - 160, f * 0.84, 1), padding: `${f * 0.28}px ${f * 0.7}px`, boxShadow: label ? '0 10px 18px rgba(0,0,0,.35)' : PAPER_SHADOW }}>{!label && hole}<span>{tag}</span></div>}
  </div>;
};

const BoldStamp: View = ({ word, n, label, tag, theme }) => {
  const frame = useCurrentFrame(), { preset: { colors, fonts }, accent, portrait } = theme, s = portrait ? 164 : 128;
  const pop = interpolate(frame, [4, 10, 15], [1.35, 0.96, 1], clamp);
  const t = upper(tag), font = fonts.display;
  return <div style={{ display: 'inline-flex', alignItems: 'stretch', height: s, boxShadow: '0 12px 34px rgba(0,0,0,.35)', borderRadius: Math.min(24, theme.preset.card.radius), overflow: 'hidden' }}>
    {label && <div style={{ minWidth: s, boxSizing: 'border-box', padding: '0 18px', display: 'grid', placeItems: 'center', background: accent, color: on(accent) }}><span style={{ fontFamily: fam(font), fontWeight: Math.max(700, fonts.displayWeight), fontSize: s * (font.startsWith('Sofia') ? 0.84 : 0.66), lineHeight: 1, fontVariantNumeric: 'lining-nums', transform: `scale(${pop})` }}>{pad(n)}</span></div>}
    {(tag || label) && <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: `0 ${s * 0.26}px`, background: rgba(colors.scrim, 0.86), color: '#fff', whiteSpace: 'nowrap' }}>
      {label && <span style={{ fontFamily: fam(fonts.body), fontWeight: 700, fontSize: tag ? s * 0.2 : s * 0.34, lineHeight: 1.2, letterSpacing: '.08em', opacity: tag ? 0.85 : 1 }}>{word}</span>}
      {tag && <span style={{ fontFamily: fam(fonts.body), fontWeight: 800, fontSize: fit(t.replace(/\s+/g, ' '), fonts.body, room(theme) - s - 110, s * 0.4, 1, true), lineHeight: 1.15 }}>{t}</span>}
    </div>}
  </div>;
};

const MinimalLine: View = ({ word, n, label, tag, theme }) => {
  const frame = useCurrentFrame(), { preset: { fonts, colors }, accent, portrait } = theme, f = portrait ? 40 : 34;
  // Σκιά χωρίς άκρες πίσω από το κείμενο: διαβάζεται και σε φωτεινή εικόνα, χωρίς να φαίνεται πλαίσιο.
  return <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: f * 0.65, height: portrait ? 60 : 52, color: '#fff', fontFamily: fam(fonts.body), fontSize: f, lineHeight: 1.1, whiteSpace: 'nowrap', textShadow: '0 1px 3px rgba(0,0,0,.85), 0 2px 18px rgba(0,0,0,.75)' }}>
    <div style={{ position: 'absolute', inset: '-70px -130px', zIndex: -1, background: `radial-gradient(closest-side, ${rgba(colors.scrim, 0.72)}, ${rgba(colors.scrim, 0.5)} 45%, transparent)` }} />
    <span style={{ width: interpolate(frame, [4, 26], [0, portrait ? 80 : 72], clamp), height: 4, background: accent, boxShadow: '0 1px 8px rgba(0,0,0,.5)' }} />
    {label && <span style={{ fontWeight: 700, letterSpacing: '.08em' }}>{word} {pad(n)}</span>}
    {tag && <span style={{ fontWeight: 500, fontSize: bodyFit(theme, tag, room(theme) - 480, f) }}>{tag}</span>}
  </div>;
};

const STEP_VIEWS: Record<StepPresetId, View> = { 'editorial-pill': EditorialPill, 'progress-counter': ProgressCounter, 'paper-tag': PaperTag, 'bold-stamp': BoldStamp, 'minimal-line': MinimalLine };

/** Η ένδειξη πάνω αριστερά. Ό,τι δεν είναι βήμα (τόπος, χρονολογία, «ΝΕΟ») έχει πάντα την εμφάνιση του video preset. */
export const SceneBadge: React.FC<{ sb: Pick<Storyboard, 'scenes' | 'stepStyle'>; index: number; theme: Theme }> = ({ sb, index, theme }) => {
  const enter = useEnter(theme), raw = sb.scenes[index].topBadge, info = stepInfo(sb, index), st = stepStyle(sb);
  if (!raw) return null;
  if (!info) return <TopBadge text={raw} theme={theme} />;
  const label = st.showStepLabel, tag = st.showStageTag ? info.tag : '';
  if (!label && !tag) return null;
  const View = STEP_VIEWS[st.presetId as StepPresetId];
  // Στο classic φαίνεται αυτό ακριβώς που γράφει το badge.
  if (!View) return <TopBadge text={!label ? tag : tag && sb.scenes[index].stageTag ? `${raw} · ${tag}` : raw} theme={theme} />;
  const { portrait, preset } = theme;
  return <div style={{ position: 'absolute', left: portrait ? 80 : 110, top: portrait ? 230 : preset.texture.letterbox ? 150 : 84, maxWidth: room(theme), ...enter(), transformOrigin: 'left center' }}><View {...info} label={label} tag={tag} theme={theme} /></div>;
};
