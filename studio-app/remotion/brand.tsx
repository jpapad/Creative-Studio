import React from 'react';
import { Img, interpolate, useCurrentFrame } from 'remotion';
import type { BrandProps } from '../lib/brand';
import type { Preset } from '../lib/schema';
import { clamp, type Theme } from './theme';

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
