import React from 'react';
import { AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { showUrl, type BrandProps } from '../lib/brand';
import type { Preset } from '../lib/schema';
import { clamp, fam, on, rgba, useEnter, type Theme } from './theme';

/** Πού κάθεται το watermark, ώστε οι κάρτες να του αφήνουν χώρο. */
export function watermarkBox(preset: Preset, portrait: boolean) {
  const bar = preset.texture.letterbox ? (portrait ? 150 : 104) : 0;
  return { height: portrait ? 72 : 60, top: bar ? bar + 20 : portrait ? 130 : 44, side: portrait ? 64 : 60, bottom: bar ? bar + 20 : portrait ? 250 : 40 };
}

export const Watermark: React.FC<{ brand: BrandProps; theme: Theme }> = ({ brand: { brand, logoUrl }, theme }) => {
  const frame = useCurrentFrame();
  if (!logoUrl || !brand.logo || !brand.watermark.enabled) return null;
  const { corner, opacity } = brand.watermark;
  const b = watermarkBox(theme.preset, theme.portrait);
  const max = theme.portrait ? 260 : 240;
  const scale = Math.min(1, max / (b.height * (brand.logo.width / brand.logo.height)));
  const glow = brand.logo.tone === 'light' ? 'rgba(0,0,0,.55)' : 'rgba(255,255,255,.7)';
  return <Img src={logoUrl} style={{ position: 'absolute', height: b.height * scale, opacity: opacity * interpolate(frame, [0, 15], [0, 1], clamp), filter: `drop-shadow(0 0 5px ${glow})`, ...(corner === 'top-right' ? { top: b.top, right: b.side } : { bottom: b.bottom, [corner === 'bottom-right' ? 'right' : 'left']: b.side }) }} />;
};

/** Κάρτα κλεισίματος για όλα τα βίντεο: παίρνει το ύφος του preset και φόντο που αναδεικνύει το logo. */
export const Outro: React.FC<{ brand: BrandProps; theme: Theme }> = ({ brand: { brand, logoUrl }, theme }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const enter = useEnter(theme);
  const { preset, accent, portrait } = theme;
  const light = logoUrl ? brand.logo!.tone === 'dark' : preset.card.variant === 'cardstock' || preset.card.variant === 'bubble';
  const pick = [preset.colors.card, preset.colors.background, preset.colors.scrim].find((c) => (on(c) === '#15120f') === light);
  const bg = pick ?? (light ? '#F7F3EB' : '#14110F');
  const ink = on(bg);
  const url = showUrl(brand.outro.url), width = portrait ? 900 : 1500;
  const size = Math.min(portrait ? 76 : 88, (width - 120) / (url.length * 0.62));
  const ratio = brand.logo ? brand.logo.width / brand.logo.height : 1;
  const box = portrait ? { w: 620, h: 420 } : { w: 620, h: 320 };
  const logoW = Math.min(box.w, box.h * ratio);
  const round = preset.card.variant === 'feature' ? 99 : preset.card.radius;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, ${bg} 40%, ${rgba(ink === '#ffffff' ? '#000000' : '#8a7a60', 0.22)} 160%), ${bg}`, color: ink, alignItems: 'center', justifyContent: 'center', textAlign: 'center', opacity: interpolate(frame, [0, 14], [0, 1], clamp) * interpolate(frame, [durationInFrames - 10, durationInFrames - 1], [1, 0.0], clamp) }}>
      {logoUrl && <div style={enter(0)}><Img src={logoUrl} style={{ width: logoW, display: 'block' }} /></div>}
      {brand.outro.text.trim() && <div style={{ ...enter(2), fontFamily: fam(preset.fonts.display), fontWeight: preset.fonts.displayWeight, fontSize: portrait ? 64 : 60, lineHeight: 1.2, maxWidth: width, marginTop: logoUrl ? 60 : 0, textWrap: 'balance', textTransform: preset.card.variant === 'magazine' ? 'uppercase' : 'none' }}>{brand.outro.text}</div>}
      <div style={{ ...enter(4), marginTop: 40 }}><span style={{ display: 'inline-block', background: accent, color: on(accent), fontFamily: fam(preset.fonts.body), fontWeight: 700, fontSize: size, lineHeight: 1.15, padding: '22px 56px', borderRadius: round }}>{url}</span></div>
    </AbsoluteFill>
  );
};
