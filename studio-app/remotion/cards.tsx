import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import type { Preset, Scene, Storyboard } from '../lib/schema';
import { clamp, fam, on, PAPER, rgba, useEnter, type Theme } from './theme';

export const PAPER_SHADOW = '0 14px 28px rgba(0,0,0,0.45), 0 4px 0 #D6CFC2';

/** Η επιφάνεια κάθε preset: αυτή μοιράζονται TitleCard, ListCard, EndCard. */
function surface({ preset, accent }: Theme): React.CSSProperties {
  const { colors: c, card } = preset;
  const base: React.CSSProperties = { color: c.cardText, borderRadius: card.radius };
  const looks: Record<Preset['card']['variant'], React.CSSProperties> = {
    editorial: { background: rgba(c.card, 0.8), border: `2px solid ${accent}`, outline: `1px solid ${rgba(c.secondary, 0.75)}`, outlineOffset: -12 },
    cardstock: { backgroundColor: c.card, backgroundImage: PAPER, backgroundBlendMode: 'soft-light', boxShadow: PAPER_SHADOW },
    parchment: { background: `radial-gradient(ellipse at 30% 20%, ${rgba('#4A3B2C', 0.96)}, ${rgba(c.card, 0.96)} 70%)`, border: `1px solid ${accent}`, outline: `3px double ${rgba(accent, 0.55)}`, outlineOffset: -16 },
    magazine: { background: c.card, borderTop: `16px solid ${accent}` },
    feature: { background: rgba(c.card, 0.92), boxShadow: `inset 0 0 0 2px ${rgba('#ffffff', 0.12)}, inset 0 0 0 4px ${rgba(accent, 0.35)}` },
    dossier: { background: `linear-gradient(90deg, ${rgba(c.card, 0.94)} 60%, ${rgba(c.card, 0.7)})`, borderLeft: `6px solid ${accent}` },
    bubble: { background: c.card },
  };
  return { ...base, ...looks[card.variant] };
}

const Surface: React.FC<{ theme: Theme; tilt?: 1 | -1; style?: React.CSSProperties; enter?: React.CSSProperties; children: React.ReactNode }> = ({ theme, tilt = -1, style, enter, children }) => (
  <div style={{ ...enter, minHeight: 0 }}>
    <div style={{ ...surface(theme), ...style, transform: theme.preset.card.tilt ? `rotate(${tilt * theme.preset.card.tilt}deg)` : undefined }}>{children}</div>
  </div>
);

const display = (theme: Theme): React.CSSProperties => ({ fontFamily: fam(theme.preset.fonts.display), fontWeight: theme.preset.fonts.displayWeight, textTransform: theme.preset.card.variant === 'magazine' ? 'uppercase' : 'none' });
// Πλάτος χαρακτήρα ανά γραμματοσειρά: η πιο μεγάλη λέξη χωρά πάντα σε μία γραμμή.
const charW = (f: string) => (f.startsWith('Comfortaa') ? 0.8 : f.startsWith('Sofia') ? 0.46 : 0.68);
function titleSize(theme: Theme, text: string, width: number, max: number) {
  const longest = Math.max(1, ...text.split(/\s+/).map((w) => w.length));
  return Math.min(max * (text.length > 34 ? 0.78 : 1), width / (longest * charW(theme.preset.fonts.display)));
}

export const TitleCard: React.FC<{ sb: Storyboard; theme: Theme }> = ({ sb, theme }) => {
  const enter = useEnter(theme);
  const frame = useCurrentFrame();
  const { portrait, accent, preset } = theme;
  const { colors, fonts, card } = preset;
  const v = card.variant;
  const carded = card.title === 'card';
  const maxW = portrait ? 920 : v === 'dossier' ? 1500 : 1180;
  const size = titleSize(theme, sb.title, maxW - (carded ? 170 : 0), { editorial: 104, cardstock: 112, parchment: 104, magazine: portrait ? 190 : 210, feature: portrait ? 112 : 128, dossier: portrait ? 104 : 118, bubble: 96 }[v]);
  const center = v === 'dossier' || (portrait && carded);
  const pad = portrait ? '0 80px 620px' : `0 ${v === 'dossier' ? 120 : 110}px ${v === 'dossier' ? 290 : 220}px`;
  const grow = interpolate(frame, [8, 40], [0, 1], clamp);
  const title = <div style={{ ...display(theme), fontSize: size, lineHeight: v === 'magazine' ? 0.92 : 1.08, textWrap: 'balance', letterSpacing: v === 'dossier' ? `${interpolate(frame, [0, 120], [0.06, 0.02], clamp)}em` : v === 'feature' ? '-0.02em' : undefined, textShadow: carded ? undefined : '0 4px 40px rgba(0,0,0,.5)' }}>{sb.title}</div>;
  const meta = sb.meta && <div style={{ fontFamily: fam(fonts.body), fontSize: 36, fontWeight: 500, lineHeight: 1.3, marginTop: 22, color: v === 'editorial' ? colors.secondary : v === 'parchment' ? accent : undefined, ...(v === 'feature' ? { display: 'inline-block', background: accent, color: on(accent), padding: '10px 26px', borderRadius: 99, fontWeight: 700 } : {}) }}>{sb.meta}</div>;
  const ornament = v === 'editorial' ? <div style={{ width: 110 * grow, height: 3, background: accent, margin: center ? '0 auto 26px' : '0 0 26px' }} />
    : v === 'parchment' ? <Ornament color={accent} center={center} />
    : v === 'magazine' ? <div style={{ width: 180 * grow, height: 16, background: accent, marginBottom: 30 }} />
    : v === 'dossier' ? <div style={{ width: 2, height: 90 * grow, background: accent, margin: '0 auto 34px' }} /> : null;
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: center ? 'center' : 'flex-start', textAlign: center ? 'center' : 'left', padding: pad, color: '#fff' }}>
      {carded ? (
        <Surface theme={theme} enter={enter()} style={{ maxWidth: maxW, padding: v === 'bubble' ? '48px 64px' : '56px 76px' }}>{ornament}{title}{meta}</Surface>
      ) : (
        <div style={{ maxWidth: maxW }}>{ornament}<div style={{ ...enter(), transformOrigin: center ? 'center' : 'left bottom' }}>{title}</div><div style={{ ...enter(3), transformOrigin: 'left center' }}>{meta}</div></div>
      )}
    </AbsoluteFill>
  );
};

const Ornament: React.FC<{ color: string; center?: boolean }> = ({ color, center }) => (
  <svg width="180" height="26" viewBox="0 0 180 26" style={{ display: 'block', margin: center ? '0 auto 22px' : '0 0 22px' }} fill="none" stroke={color} strokeWidth="2"><path d="M0 13H70M110 13H180M90 2l11 11-11 11-11-11zM72 13l5-5 5 5-5 5zM98 13l5-5 5 5-5 5z" /></svg>
);

const Marker: React.FC<{ theme: Theme; i: number; fs: number }> = ({ theme, i, fs }) => {
  const { accent, preset } = theme;
  const s = fs * 0.78;
  const box: React.CSSProperties = { flex: 'none', width: s, height: s };
  switch (preset.card.marker) {
    case 'diamond': return <span style={{ flex: 'none', width: fs * 0.26, height: fs * 0.26, background: accent, transform: 'rotate(45deg)' }} />;
    case 'checkbox': return <svg style={box} viewBox="0 0 24 24" fill="none" strokeLinecap="round"><path d="M3 4l18-1 .5 18L3.5 21z" stroke={preset.colors.cardText} strokeWidth="2" /><path d="M7 12l4 5 9-13" stroke={accent} strokeWidth="3.6" /></svg>;
    case 'ornament': return <svg style={box} viewBox="0 0 24 24" fill={accent}><path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" /></svg>;
    case 'number': return <span style={{ flex: 'none', minWidth: fs * 1.5, fontFamily: fam(preset.fonts.display), fontWeight: 800, fontSize: fs * 1.35, lineHeight: 1, color: '#0369A1' }}>{i + 1}</span>;
    case 'check': return <svg style={box} viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill={accent} /><path d="M6.5 12.5l4 4 7-8" fill="none" stroke={on(accent)} strokeWidth="3" /></svg>;
    case 'line': return <span style={{ flex: 'none', width: fs * 0.8, height: 3, background: accent }} />;
    case 'ball': return <span style={{ ...box, borderRadius: 99, background: [accent, '#F472B6', '#FBBF24', '#34D399'][i % 4] }} />;
  }
};

export const ListCard: React.FC<{ title: string; items: string[]; theme: Theme }> = ({ title, items, theme }) => {
  const enter = useEnter(theme);
  const { portrait, preset, accent } = theme;
  const { card, fonts, texture, colors } = preset;
  const v = card.variant;
  // Μέγεθος από τον διαθέσιμο χώρο· τα μακριά υλικά μετρούν για δύο γραμμές.
  const width = portrait ? 920 : 760, reserve = theme.reserveTop ?? 0;
  const top = Math.max(portrait ? 230 : texture.letterbox ? 135 : 70, reserve), bottom = portrait ? 590 : texture.letterbox ? 285 : 240;
  const height = Math.min(portrait ? 1080 : 770, (portrait ? 1920 : 1080) - top - bottom);
  const heading = v === 'magazine' ? 96 : 60;
  const rows = (fs: number) => items.reduce((n, it) => n + Math.max(1, Math.ceil((it.length * fs * (fonts.body.startsWith('Comfortaa') ? 0.66 : 0.55)) / (width - 130 - fs * 1.8))), 0);
  let fs = portrait ? 46 : 40;
  while (fs > 18 && 130 + heading * 1.15 + rows(fs) * fs * 1.24 + items.length * fs * 0.5 > height) fs -= 1;
  const divider = v === 'editorial' ? rgba(colors.secondary, 0.28) : v === 'parchment' ? rgba(accent, 0.28) : v === 'magazine' ? '#D7E3EA' : v === 'dossier' ? rgba('#ffffff', 0.14) : v === 'cardstock' ? rgba('#1C1917', 0.16) : null;
  const feature = v === 'feature';
  return (
    <AbsoluteFill style={{ padding: `${top}px ${portrait ? 80 : 110}px ${bottom}px`, alignItems: portrait ? 'stretch' : 'flex-end', justifyContent: 'center' }}>
      <div style={{ width: portrait ? undefined : width }}>
        <Surface theme={theme} tilt={1} enter={enter()} style={{ padding: v === 'magazine' ? '40px 56px' : '48px 60px' }}>
          <div style={{ ...display(theme), fontSize: heading, lineHeight: 1.1, marginBottom: 14, ...(v === 'editorial' ? { fontStyle: 'italic', color: colors.secondary } : v === 'dossier' ? { color: accent } : {}) }}>{title}</div>
          {items.map((it, i) => (
            <div key={i} style={{ ...enter(i + 2), transformOrigin: 'left center', display: 'flex', gap: fs * 0.55, alignItems: 'center', fontFamily: fam(fonts.body), fontSize: fs, fontWeight: feature ? 700 : v === 'bubble' ? 600 : 400, lineHeight: 1.24, padding: `${fs * 0.22}px 0`, borderTop: divider ? `${v === 'cardstock' ? '2px dashed' : '1px solid'} ${i ? divider : 'transparent'}` : undefined }}>
              <Marker theme={theme} i={i} fs={fs} /><span>{it}</span>
            </div>
          ))}
        </Surface>
      </div>
    </AbsoluteFill>
  );
};

const Pin: React.FC<{ size: number; color: string }> = ({ size, color }) => <svg width={size} height={size} viewBox="0 0 24 24" fill={color}><path fillRule="evenodd" d="M12 1a8 8 0 0 0-8 8c0 5.6 8 14 8 14s8-8.4 8-14a8 8 0 0 0-8-8zm0 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" /></svg>;

export const TopBadge: React.FC<{ text: string; theme: Theme }> = ({ text: raw, theme }) => {
  const enter = useEnter(theme);
  const { accent, portrait, preset } = theme;
  const { badge, colors, fonts, texture } = preset;
  const text = raw.replace(/📍️?\s*/gu, '');
  const step = /^(βημα|βήμα|μέρος|μερος|κεφ|step)/i.test(text);
  const looks: Record<Preset['badge']['variant'], React.CSSProperties> = {
    hairline: { background: rgba(colors.card, 0.72), border: `1px solid ${accent}`, color: colors.cardText, padding: '14px 32px', fontSize: 34, fontFamily: fam(fonts.display) },
    cardstock: { backgroundColor: colors.card, backgroundImage: PAPER, backgroundBlendMode: 'soft-light', color: colors.cardText, padding: '16px 36px', fontSize: 40, fontFamily: fam(fonts.display), boxShadow: PAPER_SHADOW, borderRadius: 3, transform: 'rotate(-1deg)' },
    parchment: { background: rgba(colors.card, 0.94), color: '#FEF3C7', border: `1px solid ${accent}`, outline: `1px solid ${rgba(accent, 0.6)}`, outlineOffset: -8, padding: '18px 38px', fontSize: 36, fontFamily: fam(fonts.display) },
    location: { background: colors.card, color: colors.cardText, padding: '0 40px 0 0', fontSize: 64, lineHeight: 1, fontFamily: fam(fonts.display), fontWeight: 800 },
    pill: { background: accent, color: on(accent), padding: '16px 36px', borderRadius: 99, fontSize: 38, fontWeight: 800, fontFamily: fam(fonts.body) },
    chapter: { color: colors.text, fontSize: 52, fontFamily: fam(fonts.display), fontWeight: 500, textShadow: '0 2px 24px #000' },
    bubble: { background: accent, color: on(accent), padding: '18px 38px', borderRadius: 28, fontSize: 36, fontWeight: 700, fontFamily: fam(fonts.body) },
  };
  const maxWidth = portrait ? 920 : 1300;
  return (
    <div style={{ position: 'absolute', left: portrait ? 80 : 110, top: portrait ? 230 : texture.letterbox ? 150 : 84, maxWidth, ...enter(), transformOrigin: 'left center' }}>
      <div style={{ ...looks[badge.variant], ...(badge.variant === 'location' ? { display: 'flex', alignItems: 'center', gap: 30 } : {}) }}>
        {badge.variant === 'location' && <span style={{ display: 'grid', placeItems: 'center', alignSelf: 'stretch', minWidth: 104, minHeight: 104, background: accent }}>{step ? <span style={{ width: 16, height: 52, background: on(accent) }} /> : <Pin size={60} color={on(accent)} />}</span>}
        {badge.variant === 'chapter' && <span style={{ display: 'block', width: 84, height: 5, background: accent, marginBottom: 16 }} />}
        <span>{text}</span>
      </div>
    </div>
  );
};

export const EndCard: React.FC<{ card: NonNullable<Scene['endCard']>; theme: Theme }> = ({ card, theme }) => {
  const enter = useEnter(theme);
  const frame = useCurrentFrame();
  const { portrait, preset, accent } = theme;
  const { colors, fonts, rules } = preset;
  const v = preset.card.variant;
  const cta = card.cta || rules.defaultCta;
  const ad = v === 'feature';
  const pulse = ad ? 1 + Math.max(0, Math.sin((frame - 30) / 6)) * 0.035 * interpolate(frame, [30, 45], [0, 1], clamp) : 1;
  const maxW = portrait ? 920 : 1240;
  const size = titleSize(theme, card.headline, maxW - 150, v === 'magazine' ? 150 : ad ? 112 : 92);
  const button: React.CSSProperties = {
    display: 'inline-block', fontFamily: fam(v === 'magazine' || v === 'cardstock' ? fonts.display : fonts.body), fontWeight: 700, fontSize: ad ? 54 : v === 'magazine' ? 60 : v === 'cardstock' ? 46 : 38, lineHeight: 1.15, padding: ad ? '30px 72px' : '20px 46px', background: accent, color: on(accent),
    borderRadius: ad ? 99 : v === 'bubble' ? 28 : v === 'cardstock' ? 3 : 0, transform: ad ? `scale(${pulse})` : v === 'cardstock' ? 'rotate(1deg)' : undefined,
    ...(v === 'cardstock' ? { boxShadow: '0 5px 0 #B45309' } : {}), ...(v === 'dossier' ? { background: 'transparent', color: colors.text, border: `2px solid ${accent}` } : {}),
  };
  return (
    <AbsoluteFill style={{ background: rgba(colors.scrim, (v === 'dossier' ? 0.75 : ad ? 0.6 : 0.42) * interpolate(frame, [0, 24], [0, 1], clamp)), alignItems: 'center', justifyContent: 'center', padding: portrait ? '0 80px 160px' : '0 120px 120px' }}>
      <Surface theme={theme} enter={enter()} style={{ textAlign: 'center', padding: portrait ? '76px 60px' : '68px 110px', maxWidth: maxW, ...(v === 'dossier' ? { background: 'none', border: 0 } : {}) }}>
        {v === 'parchment' && <Ornament color={accent} center />}
        <div style={{ ...display(theme), fontSize: size, lineHeight: v === 'magazine' ? 0.95 : 1.08, textWrap: 'balance' }}>{card.headline}</div>
        {card.subline && <div style={{ ...enter(2), fontFamily: fam(fonts.body), fontSize: 40, lineHeight: 1.35, marginTop: 24 }}>{card.subline}</div>}
        {cta && <div style={{ ...enter(4), marginTop: 44 }}><span style={button}>{cta}</span></div>}
      </Surface>
    </AbsoluteFill>
  );
};
