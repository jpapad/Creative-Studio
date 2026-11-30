import type React from 'react';
import { Easing, interpolate, spring, useCurrentFrame } from 'remotion';
import { FPS } from '../lib/schema';
import type { Preset, SubtitleStyle } from '../lib/schema';

export type Theme = { preset: Preset; accent: string; portrait: boolean; subtitle: SubtitleStyle; /** Το watermark πιάνει την πάνω δεξιά γωνία ως αυτό το ύψος. */ reserveTop?: number };
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
/** Georgia: system font με ελληνικά. Το Playfair Display δεν έχει ελληνικούς χαρακτήρες. */
export const fam = (f: string) => `"${f}", ${['Georgia', 'GFS Didot', 'Literata Variable'].includes(f) ? '"Noto Serif Display Variable", serif' : 'sans-serif'}`;
export const rgba = (hex: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** Σκούρο ή λευκό κείμενο πάνω σε χρώμα, όποιο δίνει μεγαλύτερη αντίθεση. */
export const on = (hex: string) => (lum(hex) > 0.22 ? '#15120f' : '#ffffff');

/** Η είσοδος στοιχείων κάθε preset. `i` = σειρά εμφάνισης. */
export function useEnter(theme: Theme) {
  const frame = useCurrentFrame();
  const kind = theme.preset.animation;
  const step = { soft: 5, drop: 5, slow: 4, slide: 4, snap: 2, dread: 4, bounce: 4 }[kind];
  return (i = 0): React.CSSProperties => {
    const f = frame - 4 - i * step;
    const ease = (d: number) => interpolate(f, [0, d], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 0.7, 0.2, 1) });
    const sp = (config: object) => spring({ frame: Math.max(0, f), fps: FPS, config });
    const shown = interpolate(f, [0, 4], [0, 1], clamp);
    switch (kind) {
      case 'soft': return { opacity: ease(26), transform: `translateY(${(1 - ease(26)) * 28}px)` };
      case 'drop': { const s = sp({ damping: 13, stiffness: 130 }); return { opacity: shown, transform: `translateY(${(1 - s) * -46}px) rotate(${(1 - s) * (i % 2 ? 4 : -4)}deg)` }; }
      case 'slow': return { opacity: interpolate(f, [0, 32], [0, 1], clamp) };
      case 'slide': return { opacity: ease(16), transform: `translateX(${(1 - ease(20)) * -110}px)` };
      case 'snap': { const s = sp({ damping: 15, stiffness: 260, mass: 0.6 }); return { opacity: shown, transform: `scale(${0.6 + s * 0.4})` }; }
      case 'dread': return { opacity: interpolate(f, [0, 26], [0, 1], clamp), transform: `scale(${1.07 - 0.07 * interpolate(f, [0, 70], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) })})` };
      case 'bounce': { const s = sp({ damping: 9, stiffness: 120, mass: 0.8 }); return { opacity: shown, transform: `translateY(${(1 - s) * 50}px) scale(${0.7 + s * 0.3})` }; }
    }
  };
}

const svg = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
/** Ίνες χαρτιού: δύο στρώσεις θορύβου, με φωτισμό ώστε να μοιάζουν ανάγλυφες. */
export const PAPER = svg('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><filter id="p" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035 .05" numOctaves="5" seed="8" stitchTiles="stitch" result="n"/><feDiffuseLighting in="n" lighting-color="#fff" surfaceScale="2.2"><feDistantLight azimuth="50" elevation="30"/></feDiffuseLighting></filter><rect width="600" height="600" filter="url(#p)"/></svg>');
export const FILM = svg('<svg xmlns="http://www.w3.org/2000/svg" width="420" height="420"><filter id="f"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  2.6 0 0 0 -.95"/></filter><filter id="g"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="9" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  2.6 0 0 0 -.95"/></filter><rect width="420" height="420" filter="url(#f)"/><rect width="420" height="420" filter="url(#g)" opacity=".7"/></svg>');
