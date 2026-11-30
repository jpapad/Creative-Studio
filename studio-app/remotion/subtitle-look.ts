import type React from 'react';
import { presetEffect } from '../lib/subtitle';
import type { Preset, SubtitleStyle } from '../lib/schema';
import { PAPER_SHADOW } from './cards';
import { fam, on, PAPER, rgba } from './theme';

const SOFT = '0 1px 3px rgba(0,0,0,.65), 0 3px 22px rgba(0,0,0,.6)', STRONG = '0 2px 5px rgba(0,0,0,.8), 0 4px 34px rgba(0,0,0,.75)';
const HALO = '0 0 3px #fff, 0 0 8px rgba(255,255,255,.95), 0 0 26px rgba(255,255,255,.8)';
export const parseColor = (c: string) => {
  const m = /^rgba\(([^)]+)\)$/.exec(c);
  if (!m) return { hex: c, alpha: 1 };
  const [r, g, b, a] = m[1].split(',').map(Number);
  return { hex: '#' + [r, g, b].map((x) => Math.min(255, x).toString(16).padStart(2, '0')).join(''), alpha: a };
};
export const isLight = (hex: string) => on(hex) === '#15120f';

/** Οι πραγματικές τιμές: όπου το style έχει null, ό,τι ορίζει το video preset. Το μοιράζονται βίντεο, chips και αποθήκευση. */
export function subtitleLook(st: SubtitleStyle, preset: Preset) {
  const { captions: c, fonts, colors, card } = preset;
  const box = st.styleMode === 'box', karaoke = st.styleMode === 'karaoke';
  const family = st.fontFamily ?? fonts.caption;
  const light = isLight(st.textColor);
  const fits = (h: string) => isLight(h) !== light;
  const autoBox = c.background && fits(c.background) ? c.background : rgba([colors.card, colors.scrim].find(fits) ?? (light ? '#14110F' : '#FAF7F0'), 0.86);
  const paper = box && (st.shadow ? st.shadow === 'paper' : card.variant === 'cardstock');
  return {
    box, karaoke, light, paper, family, text: st.textColor, hi: st.highlightColor, mode: st.styleMode,
    weight: st.fontWeight ?? (karaoke ? Math.max(c.weight, family === 'GFS Didot' ? 400 : 700) : c.weight),
    uppercase: st.uppercase ?? c.uppercase,
    background: st.backgroundColor ?? autoBox,
    stroke: st.strokeColor ?? (st.styleMode === 'outline' ? (light ? '#000000' : '#FFFFFF') : null),
    radius: st.borderRadius ?? (c.background ? card.radius : Math.max(card.radius, 14)),
    shadow: st.shadow, strongByDefault: c.shadow === 'strong' || karaoke,
    effect: presetEffect(st, preset), animation: st.animation,
    /** Δικό του στυλ και όχι του video preset: οι γραμμές μετρώνται με το πλάτος της γραμματοσειράς του. */
    own: st.fontFamily !== null || st.fontWeight !== null || st.uppercase !== null || st.strokeColor !== null || st.styleMode === 'outline' || st.styleMode === 'neon',
  };
}
export type Look = ReturnType<typeof subtitleLook>;

/** Μέσο πλάτος χαρακτήρα σε em, με περιθώριο ασφαλείας. */
export const charWidth = (l: Look) => (l.family.startsWith('Sofia') ? 0.36 : l.family.startsWith('Comfortaa') ? 0.66 : 0.54) * (l.weight >= 700 ? 1.06 : 1) * (l.uppercase ? 1.2 : 1);

export function boxStyle(l: Look, size: number, bottom = true): React.CSSProperties {
  const shadow = l.box ? 'none'
    : l.mode === 'neon' ? `0 0 ${size * 0.08}px ${l.hi}, 0 0 ${size * 0.22}px ${l.hi}, 0 0 ${size * 0.5}px ${l.hi}, 0 0 ${size}px ${rgba(l.hi, 0.7)}, 0 2px 4px rgba(0,0,0,.55)`
    : !l.light && !l.stroke ? HALO
    : l.shadow === 'none' ? 'none'
    : l.shadow === 'strong' || !bottom || (!l.shadow && l.strongByDefault) ? STRONG : SOFT;
  return {
    fontFamily: fam(l.family), fontWeight: l.weight, textTransform: l.uppercase ? 'uppercase' : 'none', color: l.text, textShadow: shadow,
    // paint-order: το περίγραμμα μένει πίσω από το γράμμα και δεν το λεπταίνει.
    ...(l.stroke ? { WebkitTextStroke: `${Math.round(size * 0.16 * 10) / 10}px ${l.stroke}`, paintOrder: 'stroke fill', strokeLinejoin: 'round' } : {}),
    ...(l.box ? { backgroundColor: l.background, padding: '16px 40px', borderRadius: l.radius } : {}),
    ...(l.paper ? { backgroundImage: PAPER, backgroundBlendMode: 'soft-light', boxShadow: PAPER_SHADOW } : {}),
  };
}

/** `up`: μεγέθυνση ενεργής λέξης στο karaoke. */
export function wordStyle(l: Look, now: boolean, key: boolean, up = 1): React.CSSProperties {
  if (l.karaoke) return { display: 'inline-block', margin: '0 .13em', transform: `scale(${up})`, color: now ? l.hi : undefined, textShadow: now && l.light ? `0 2px 5px rgba(0,0,0,.9), 0 0 30px ${rgba(l.hi, 0.55)}` : undefined };
  if (l.effect === 'keyword' && key) return { background: l.hi, color: on(l.hi), padding: '0 16px', borderRadius: 12, textShadow: 'none', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' };
  if (l.effect === 'marker' && now) return { background: `linear-gradient(${l.hi}, ${l.hi})`, boxShadow: `0 0 0 6px ${l.hi}`, borderRadius: 2 };
  if (l.effect === 'tint' && now) return { color: l.hi };
  return {};
}
