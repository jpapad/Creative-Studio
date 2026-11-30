import React from 'react';
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { BrandProps } from '../lib/brand';
import { FPS } from '../lib/schema';
import { qrPath } from '../lib/qr';
import { clamp, fam, FILM, on, PAPER, rgba, type Theme } from './theme';

export const PAPER_BG = '#FAF6F0', INK = '#1C1917', GOLD = '#D4AF6A';
export const SERIF = 'Noto Serif Display Variable';
/** Στρώσεις χαρτιού κάτω από την κάρτα και μαλακή σκιά από πίσω. */
export const LAYERS = '0 5px 0 #EBE3D6, 0 10px 0 #D6CFC2, 0 15px 0 #C3B9A8, 0 34px 60px rgba(0,0,0,.42), 0 8px 18px rgba(0,0,0,.28)';

/** Ο serif τίτλος: του preset αν είναι serif, αλλιώς Noto Serif Display. Όλα με ελληνικά. */
export const serifOf = (theme: Theme) => (['Georgia', 'GFS Didot', 'Literata Variable', SERIF].includes(theme.preset.fonts.display) ? theme.preset.fonts.display : SERIF);
const charW = (f: string) => (f.startsWith('Sofia') ? 0.46 : f.startsWith('Comfortaa') ? 0.72 : 0.6);

/** Το μεγαλύτερο μέγεθος ώστε κάθε λέξη να χωρά στη γραμμή και όλο το κείμενο σε maxLines. */
export function fit(text: string, font: string, width: number, max: number, maxLines: number, upper = false) {
  const cw = charW(font) * (upper ? 1.15 : 1), words = text.split(/\s+/).filter(Boolean);
  for (let s = max; s > 20; s -= 2) {
    const per = width / (s * cw);
    if (words.some((w) => w.length > per)) continue;
    let n = 1, at = 0;
    for (const w of words) { if (at && at + 1 + w.length > per) { n++; at = w.length; } else at += (at ? 1 : 0) + w.length; }
    if (n <= maxLines) return s;
  }
  return 20;
}

/** Χρονισμός ανάλογος της διάρκειας: και στο 1,5s όλα έχουν μπει πριν τη μέση. */
export function useBumper() {
  const frame = useCurrentFrame();
  const { durationInFrames: total } = useVideoConfig();
  const k = Math.min(1, total / 85);
  const show = (i: number, d = 16) => { const p = interpolate(frame, [i * 6 * k, (i * 6 + d) * k], [0, 1], clamp); return 1 - (1 - p) ** 3; };
  const rise = (i: number, px = 34): React.CSSProperties => ({ opacity: show(i), transform: `translateY(${(1 - show(i)) * px}px)` });
  const pop = (i: number, config: object = { damping: 12, stiffness: 120 }) => spring({ frame: Math.max(0, (frame - i * 6 * k) / k), fps: FPS, config });
  return { frame, total, k, show, rise, pop, leave: (n: number) => interpolate(frame, [total - n, total - 1], [1, 0], clamp) };
}

/** Το logo με πλάκα αντίθεσης όπου αλλιώς θα χανόταν στο φόντο. */
export const Logo: React.FC<{ brand: BrandProps | null; ground: 'light' | 'dark'; w: number; h: number; style?: React.CSSProperties }> = ({ brand, ground, w, h, style }) => {
  const logo = brand?.brand.logo;
  if (!brand?.logoUrl || !logo) return null;
  const clash = logo.tone === ground, r = logo.width / logo.height, width = Math.min(w, h * r) * (clash ? 0.86 : 1);
  return <div style={{ flex: 'none', ...style, ...(clash ? { background: ground === 'light' ? INK : PAPER_BG, padding: '14px 24px', borderRadius: 10 } : {}) }}><Img src={brand.logoUrl} style={{ width, height: width / r, display: 'block' }} /></div>;
};

const ICON = { time: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 6.5V12l4 2.5', people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.4a3.5 3.5 0 0 1 0 6.4M18 14.4c2.2.8 3.5 2.6 3.5 5.6' };
export const Badges: React.FC<{ items: string[]; theme: Theme; tone: 'light' | 'dark'; size?: number; center?: boolean; style?: (i: number) => React.CSSProperties }> = ({ items, theme, tone, size = 32, center, style }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: size * 0.45, justifyContent: center ? 'center' : 'flex-start' }}>
    {items.map((t, i) => {
      const icon = /ώρ|λεπτ|hour|min/i.test(t) ? ICON.time : /μερίδ|άτομ|serv/i.test(t) ? ICON.people : null;
      return <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.35, maxWidth: '100%', fontFamily: fam(theme.preset.fonts.body), fontSize: size, fontWeight: 600, lineHeight: 1.2, padding: `${size * 0.32}px ${size * 0.7}px`, borderRadius: 99, color: tone === 'light' ? INK : '#fff', background: tone === 'light' ? rgba(INK, 0.07) : 'rgba(0,0,0,.38)', border: `1.5px solid ${tone === 'light' ? rgba(INK, 0.22) : 'rgba(255,255,255,.4)'}`, ...style?.(i) }}>
        {icon && <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ flex: 'none' }}><path d={icon} /></svg>}{t}
      </span>;
    })}
  </div>
);

/** Πάντα σκούρο σε λευκό, με ήσυχη ζώνη 4 modules: διαβάζεται από κάθε κινητό. */
export const Qr: React.FC<{ url: string | null; size: number; style?: React.CSSProperties }> = ({ url, size, style }) => {
  const qr = React.useMemo(() => (url ? qrPath(url) : null), [url]);
  if (!qr) return null;
  return <svg width={size} height={size} viewBox={`-4 -4 ${qr.size + 8} ${qr.size + 8}`} shapeRendering="crispEdges" style={{ display: 'block', flex: 'none', background: '#fff', borderRadius: 14, ...style }}><path d={qr.d} fill="#111" /></svg>;
};

export const PaperCard: React.FC<{ style?: React.CSSProperties; children: React.ReactNode }> = ({ style, children }) => (
  <div style={{ backgroundColor: PAPER_BG, backgroundImage: PAPER, backgroundBlendMode: 'soft-light', color: INK, boxShadow: LAYERS, borderRadius: 6, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', ...style }}>{children}</div>
);

export const Url: React.FC<{ text: string; theme: Theme; width: number; max: number; style?: React.CSSProperties }> = ({ text, theme, width, max, style }) => {
  if (!text) return null;
  // Ό,τι δεν χωρά σε μία γραμμή σπάει σε δύο, κατά προτίμηση μετά από κάθετο ή τελεία, αντί να γίνει δυσανάγνωστο.
  const line = (width - 80) / (text.length * 0.64), size = Math.max(24, Math.min(max, line >= 34 ? line : Math.min(34, line * 1.7)));
  return <span style={{ display: 'inline-block', maxWidth: width, background: theme.accent, color: on(theme.accent), fontFamily: fam(theme.preset.fonts.body), fontWeight: 700, textAlign: 'center', fontSize: size, lineHeight: 1.2, padding: `${size * 0.4}px ${size * 0.8}px`, borderRadius: theme.preset.card.variant === 'feature' ? 99 : Math.max(8, theme.preset.card.radius), overflowWrap: 'anywhere', hyphens: 'none', textWrap: 'balance', ...style }}>{text.split(/(?<=[/.])/).map((t, i) => <React.Fragment key={i}>{i > 0 && <wbr />}{t}</React.Fragment>)}</span>;
};

/** Η υφή του preset, για templates που γεμίζουν το κάδρο. */
export const Grain: React.FC<{ theme: Theme }> = ({ theme: { preset: { texture } } }) =>
  texture.type === 'paper' ? <AbsoluteFill style={{ backgroundImage: PAPER, backgroundSize: '600px 600px', opacity: texture.opacity, mixBlendMode: 'soft-light' }} />
  : texture.type === 'film' ? <AbsoluteFill style={{ backgroundImage: FILM, opacity: texture.opacity }} /> : null;
/** Γωνίες κάρτας όπως στο preset. */
export const radiusOf = (theme: Theme) => theme.preset.card.radius;
