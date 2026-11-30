import React from 'react';
import { AbsoluteFill, Img, interpolate } from 'remotion';
import type { BrandProps } from '../lib/brand';
import type { OutroTemplate } from '../lib/bumper-catalog';
import { handleText, metaBadges, outroHeadline, outroUrlText, safeUrl, type OutroConfig } from '../lib/bumpers';
import type { ObjectPosition } from '../lib/schema';
import { Badges, fit, Grain, LAYERS, Logo, PaperCard, Qr, radiusOf, serifOf, Url, useBumper } from './bumper-parts';
import { clamp, fam, on, rgba, type Theme } from './theme';

export type OutroProps = { cfg: OutroConfig; title: string; meta: string; ingredients: string[]; /** Ο τίτλος που έχει η λίστα μέσα στο βίντεο. */ listTitle?: string; theme: Theme; brand: BrandProps | null; image: string | null; focus?: ObjectPosition };
const SOCIAL = [
  { name: 'Instagram', bg: 'linear-gradient(45deg, #F9CE34, #EE2A7B 50%, #6228D7)', icon: <g fill="none" stroke="#fff" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5.5" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.2" cy="6.8" r=".7" fill="#fff" /></g> },
  { name: 'TikTok', bg: '#111', icon: <path d="M13.5 3v12.2a3.3 3.3 0 1 1-3.3-3.3M13.5 3c.3 3 2.3 5 5.3 5.2" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" /> },
  { name: 'YouTube', bg: '#FF0033', icon: <><rect x="2" y="5" width="20" height="14" rx="4.5" fill="#fff" /><path d="M10 9l5.5 3-5.5 3z" fill="#FF0033" /></> },
];

type View = React.FC<OutroProps>;
/** Ό,τι μοιράζονται όλα τα templates. */
function useOutro({ cfg, title, theme, brand, image, focus }: OutroProps) {
  const bumper = useBumper(), { frame, show, rise, leave } = bumper;
  const { preset, accent, portrait } = theme;
  const { colors, fonts, card } = preset;
  // Φόντο που αναδεικνύει το logo, από τα χρώματα του preset.
  const logo = brand?.logoUrl ? brand.brand.logo : null;
  const light = logo ? logo.tone === 'dark' : card.variant === 'cardstock' || card.variant === 'bubble';
  const bg = [colors.card, colors.background, colors.scrim].find((c) => (on(c) === '#15120f') === light) ?? (light ? '#F7F3EB' : '#14110F');
  const ink = on(bg), ground = light ? 'light' : 'dark';
  const url = outroUrlText(cfg), handle = handleText(cfg.socialHandle), qr = cfg.showQrCode ? safeUrl(cfg.recipeUrl) : null;
  const headline = outroHeadline(cfg);
  const serif = serifOf(theme), body = fam(fonts.body);
  const wrap: React.CSSProperties = { background: `radial-gradient(ellipse at 50% 40%, ${bg} 40%, ${rgba(light ? '#8a7a60' : '#000000', 0.22)} 160%), ${bg}`, color: ink, alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: portrait ? '150px 80px 250px' : '70px 120px', opacity: interpolate(frame, [0, 14], [0, 1], clamp) * leave(10) };
  const head = (text: string, width: number, max: number, lines: number, i: number, font = serif, fontWeight?: number) => text && <div style={{ ...rise(i), fontFamily: fam(font), fontWeight, fontSize: fit(text, font, width, max, lines), lineHeight: 1.16, maxWidth: width, textWrap: 'balance' }}>{text}</div>;

  return { ...bumper, show, title, theme, brand, image, focus, preset, accent, portrait, colors, fonts, card, logo, light, bg, ink, ground, headline, url, handle, qr, serif, body, wrap, head } as const;
}

const SocialFollow: View = (props) => {
  const { theme, brand, portrait, light, ink, ground, headline, url, handle, body, wrap, head, rise, pop } = useOutro(props);
    const s = portrait ? 190 : 170;
    return (
      <AbsoluteFill style={{ ...wrap, gap: portrait ? 64 : 44 }}>
        <Logo brand={brand} ground={ground} w={portrait ? 460 : 420} h={portrait ? 260 : 170} style={rise(0)} />
        {head(headline || 'Ακολούθησέ μας', portrait ? 900 : 1500, portrait ? 88 : 84, 3, 1)}
        <div style={{ display: 'flex', gap: portrait ? 60 : 70 }}>{SOCIAL.map((x, i) => { const p = pop(2 + i, { damping: 9, stiffness: 130 }); return (
          <div key={x.name} style={{ opacity: interpolate(p, [0, 0.3], [0, 1], clamp), transform: `scale(${Math.max(0, p)}) rotate(${(1 - p) * -30}deg)` }}>
            <div style={{ width: s, height: s, borderRadius: s * 0.26, background: x.bg, display: 'grid', placeItems: 'center', boxShadow: light ? '0 14px 36px rgba(0,0,0,.3)' : '0 14px 36px rgba(0,0,0,.3), 0 0 0 2px rgba(255,255,255,.28)' }}><svg width={s * 0.6} height={s * 0.6} viewBox="0 0 24 24">{x.icon}</svg></div>
            <div style={{ fontFamily: body, fontSize: 30, fontWeight: 600, marginTop: 16 }}>{x.name}</div>
          </div>); })}</div>
        {handle && <div style={{ ...rise(5), fontFamily: body, fontWeight: 800, fontSize: Math.min(portrait ? 92 : 96, (portrait ? 880 : 1500) / (handle.length * 0.64)), lineHeight: 1.15, color: ink }}>{handle}</div>}
        {url && <div style={rise(6)}><Url text={url} theme={theme} width={portrait ? 880 : 1300} max={44} /></div>}
      </AbsoluteFill>
    );
};

const CleanFade: View = (props) => {
  const { frame, title, brand, portrait, logo, ground, headline, url, handle, serif, body, wrap, head, show, leave } = useOutro(props);
  return (
    <AbsoluteFill style={{ ...wrap, opacity: interpolate(frame, [0, 22], [0, 1], clamp) * leave(22), gap: portrait ? 60 : 46 }}>
      {logo ? <Logo brand={brand} ground={ground} w={portrait ? 700 : 720} h={portrait ? 520 : 380} style={{ opacity: show(1, 30), transform: `scale(${interpolate(frame, [0, 150], [0.97, 1.03])})` }} /> : head(title, portrait ? 900 : 1500, 120, 4, 1)}
      {headline && <div style={{ opacity: show(3, 26), fontFamily: fam(serif), fontSize: fit(headline, serif, portrait ? 880 : 1400, 60, 3), lineHeight: 1.25, maxWidth: portrait ? 880 : 1400, textWrap: 'balance' }}>{headline}</div>}
      {(url || handle) && <div style={{ opacity: 0.85 * show(4, 26), fontFamily: body, fontWeight: 600, fontSize: Math.max(32, Math.min(44, (portrait ? 880 : 1400) / ((url || handle).length * 0.62))), maxWidth: portrait ? 880 : 1400, overflowWrap: 'anywhere', textWrap: 'balance' }}>{(url || handle).split(/(?<=[/.])/).map((t, i) => <React.Fragment key={i}>{i > 0 && <wbr />}{t}</React.Fragment>)}</div>}
    </AbsoluteFill>
  );
};

const PaperStamp: View = (props) => {
  const { theme, brand, image, focus, accent, portrait, fonts, card, bg, headline, url, handle, qr, serif, body, wrap, head, show, rise, pop } = useOutro(props);
    const s = pop(0), w = portrait ? 880 : 1260, font = card.variant === 'cardstock' ? fonts.display : serif;
    const text = <>{head(headline, portrait ? w - 140 : qr ? 640 : w - 180, portrait ? 80 : 72, 4, 2, font)}<div style={{ width: 150 * show(3), height: 5, background: accent, borderRadius: 3 }} />{url && <div style={rise(4)}><Url text={url} theme={theme} width={portrait ? w - 140 : qr ? 640 : w - 180} max={46} /></div>}{handle && <div style={{ ...rise(5), fontFamily: body, fontSize: Math.min(38, (portrait ? w - 140 : qr ? 640 : w - 180) / (handle.length * 0.68)), fontWeight: 600 }}>{handle}</div>}</>;
    return (
      <AbsoluteFill style={{ ...wrap, background: bg }}>
        {image && <Img src={image} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: focus, filter: 'blur(14px) brightness(.62)', transform: 'scale(1.1)' }} />}
        <PaperCard style={{ position: 'relative', width: w, padding: portrait ? '76px 70px' : '58px 80px', gap: portrait ? 42 : 34, opacity: interpolate(s, [0, 0.25], [0, 1], clamp), transform: `translateY(${(1 - s) * 320}px) rotate(${1 + (1 - s) * 8}deg) scale(${0.84 + s * 0.16})` }}>
          <Logo brand={brand} ground="light" w={portrait ? 440 : 380} h={portrait ? 240 : 150} style={{ opacity: show(1) }} />
          {portrait ? <>{text}<Qr url={qr} size={360} style={{ opacity: show(5) }} /></> : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 60 }}><div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}>{text}</div><Qr url={qr} size={340} style={{ opacity: show(4) }} /></div>}
        </PaperCard>
      </AbsoluteFill>
    );
};

const RecipeCta: View = (props) => {
  const { frame, theme, brand, image, focus, accent, portrait, card, ground, headline, url, handle, qr, body, wrap, head, rise } = useOutro(props);
  const photo = image && <div style={{ ...rise(0), flex: 'none', width: portrait ? 800 : 640, height: portrait ? 500 : 720, borderRadius: card.radius || 10, overflow: 'hidden', border: `3px solid ${accent}`, boxShadow: '0 24px 70px rgba(0,0,0,.35)' }}><Img src={image} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: focus, transform: `scale(${interpolate(frame, [0, 150], [1, 1.08])})` }} /></div>;
  const col = portrait ? 900 : image ? 900 : 1400;
  const hint = qr && <div style={{ fontFamily: body, fontSize: 30, fontWeight: 600, opacity: 0.8 }}>Σκάναρε για τη συνταγή</div>;
  return (
    <AbsoluteFill style={{ ...wrap, flexDirection: portrait ? 'column' : 'row', gap: portrait ? 44 : 90 }}>
      {portrait && <Logo brand={brand} ground={ground} w={420} h={150} style={rise(0)} />}
      {photo}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: portrait ? 38 : 34, maxWidth: col }}>
        {!portrait && <Logo brand={brand} ground={ground} w={420} h={140} style={rise(1)} />}
        {head(headline, col, portrait ? 68 : 72, 3, 2)}
        {url && <div style={rise(3)}><Url text={url} theme={theme} width={col} max={portrait ? 54 : 52} /></div>}
        {qr && <div style={{ ...rise(4), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}><Qr url={qr} size={portrait ? 380 : 330} />{hint}</div>}
        {handle && !qr && <div style={{ ...rise(5), fontFamily: body, fontSize: 40, fontWeight: 600 }}>{handle}</div>}
      </div>
    </AbsoluteFill>
  );
};

const Bookmark: React.FC<{ size: number; color: string }> = ({ size, color }) => <svg width={size} height={size} viewBox="0 0 24 24" style={{ flex: 'none', display: 'block' }}><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-5-7 5V4a1 1 0 0 1 1-1z" fill={color} /></svg>;

/** Ό,τι χρειάζεται για να το θυμηθεί κάποιος αργότερα: τίτλος, χρόνος, μερίδες, υλικά. */
const RecapSave: View = (props) => {
  const { theme, brand, title, accent, portrait, colors, fonts, card, ground, headline, url, body, wrap, head, rise, pop } = useOutro(props);
  const badges = metaBadges(props.meta), all = props.ingredients, max = portrait ? 5 : 6, list = all.length > max ? all.slice(0, max) : all, more = all.length - list.length;
  const w = portrait ? 880 : 860, tone = on(colors.card) === '#ffffff' ? 'dark' : 'light', col = portrait ? 880 : 660;
  const p = pop(3, { damping: 9, stiffness: 130 });
  const side = <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: portrait ? 34 : 38, maxWidth: col }}>
    {!portrait && <Logo brand={brand} ground={ground} w={380} h={150} style={rise(2)} />}
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: portrait ? 20 : 30 }}>
      <div style={{ opacity: interpolate(p, [0, 0.3], [0, 1], clamp), transform: `translateY(${(1 - p) * -40}px) scale(${Math.max(0, 0.5 + p * 0.5)})` }}><Bookmark size={portrait ? 84 : 124} color={accent} /></div>
      {head(headline, col, portrait ? 64 : 72, portrait ? 3 : 4, 4, fonts.display, fonts.displayWeight)}
    </div>
    {url && <div style={rise(5)}><Url text={url} theme={theme} width={col} max={48} /></div>}
  </div>;
  return (
    <AbsoluteFill style={{ ...wrap, flexDirection: portrait ? 'column' : 'row', gap: portrait ? 50 : 90, padding: portrait ? '150px 80px 250px' : '60px 110px' }}>
      <Grain theme={theme} />
      {portrait && <Logo brand={brand} ground={ground} w={400} h={130} style={rise(0)} />}
      <div style={{ ...rise(1), position: 'relative', flex: 'none', boxSizing: 'border-box', width: w, padding: portrait ? '48px 56px' : '48px 60px', textAlign: 'left', background: colors.card, color: colors.cardText, borderRadius: radiusOf(theme), border: card.variant === 'cardstock' ? undefined : `3px solid ${rgba(accent, 0.7)}`, boxShadow: card.variant === 'cardstock' ? LAYERS : '0 24px 70px rgba(0,0,0,.35)', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <div style={{ fontFamily: fam(fonts.display), fontWeight: fonts.displayWeight, fontSize: fit(title, fonts.display, w - 130, 72, portrait ? 4 : 3), lineHeight: 1.14, textWrap: 'balance' }}>{title}</div>
        {badges.length > 0 && <Badges items={badges} theme={theme} tone={tone} size={portrait ? 32 : 28} />}
        {list.length > 0 && <>
          <div style={{ height: 2, background: rgba(accent, 0.6) }} />
          <div style={{ fontFamily: body, fontWeight: 700, fontSize: portrait ? 36 : 32 }}>{props.listTitle || card.listTitle}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: portrait ? 12 : 10, fontFamily: body, fontSize: portrait ? 34 : 30, lineHeight: 1.25 }}>
            {list.map((x, i) => <div key={i} style={{ ...rise(2 + i * 0.5, 14), display: 'flex', gap: 18 }}><span style={{ flex: 'none', width: 11, height: 11, marginTop: '.42em', background: accent, borderRadius: card.variant === 'magazine' ? 0 : 99 }} /><span style={{ minWidth: 0, overflow: 'hidden', overflowWrap: 'anywhere', display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2 }}>{x}</span></div>)}
            {more > 0 && <div style={{ opacity: 0.75, paddingLeft: 29 }}>και {more} ακόμη</div>}
          </div>
        </>}
      </div>
      {side}
    </AbsoluteFill>
  );
};

const NextFeature: View = (props) => {
  const { frame, theme, brand, image, focus, accent, portrait, colors, fonts, card, ground, headline, url, wrap, head, rise, show } = useOutro(props);
  const w = portrait ? 900 : 1560, inner = portrait ? w - 120 : image ? w - 620 - 140 : w - 160, tone = on(colors.card) === '#ffffff' ? 'dark' : 'light';
  return (
    <AbsoluteFill style={{ ...wrap, gap: portrait ? 60 : 44 }}>
      <Grain theme={theme} />
      <Logo brand={brand} ground={ground} w={portrait ? 420 : 360} h={portrait ? 180 : 120} style={rise(0)} />
      <div style={{ ...rise(1), position: 'relative', width: w, overflow: 'hidden', display: 'flex', flexDirection: portrait ? 'column' : 'row', alignItems: 'stretch', background: colors.card, color: colors.cardText, borderRadius: radiusOf(theme), border: tone === 'dark' ? `2px solid ${rgba(accent, 0.6)}` : undefined, boxShadow: card.variant === 'cardstock' ? LAYERS : '0 24px 70px rgba(0,0,0,.35)' }}>
        {image && <div style={{ flex: 'none', width: portrait ? '100%' : 620, height: portrait ? 560 : undefined, minHeight: portrait ? undefined : 560, position: 'relative', overflow: 'hidden' }}><Img src={image} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: focus, transform: `scale(${interpolate(frame, [0, 150], [1.08, 1])})` }} /></div>}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: portrait || !image ? 'center' : 'flex-start', textAlign: portrait || !image ? 'center' : 'left', gap: 36, padding: portrait ? '60px' : '60px 70px' }}>
          {head(headline, inner, portrait ? 80 : 84, 5, 2, fonts.display, fonts.displayWeight)}
          <div style={{ width: 140 * show(3), height: 5, background: accent }} />
          {url && <div style={rise(4)}><Url text={url} theme={theme} width={inner} max={portrait ? 54 : 50} /></div>}
          <svg width={portrait ? 110 : 96} height={portrait ? 60 : 52} viewBox="0 0 44 24" fill="none" stroke={tone === 'dark' ? colors.cardText : accent} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: show(5), transform: `translateX(${Math.sin(frame / 8) * 8}px)` }}><path d="M3 12h38M32 3l9 9-9 9" /></svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const MinimalSlate: View = (props) => {
  const { theme, brand, title, accent, portrait, fonts, logo, ground, url, body, wrap, frame, show, leave } = useOutro(props);
  // Μόνο το domain. Χωρίς logo γίνεται αυτό το κύριο στοιχείο, και χωρίς κανένα από τα δύο μένει ο τίτλος.
  const domain = url.split('/')[0], w = portrait ? 880 : 1400, name = logo ? domain : domain || title, font = logo || domain ? body : fam(fonts.display);
  const size = domain ? Math.min(logo ? 48 : 112, w / (domain.length * 0.66)) : fit(title, fonts.display, w, 120, 4);
  return (
    <AbsoluteFill style={{ ...wrap, opacity: interpolate(frame, [0, 18], [0, 1], clamp) * leave(16), gap: portrait ? 64 : 50 }}>
      <Grain theme={theme} />
      <Logo brand={brand} ground={ground} w={portrait ? 660 : 640} h={portrait ? 440 : 320} style={{ opacity: show(0, 24) }} />
      <div style={{ width: 160 * show(2, 24), height: 2, background: accent }} />
      {name && <div style={{ opacity: show(2, 24), fontFamily: font, fontWeight: domain ? 600 : fonts.displayWeight, fontSize: size, lineHeight: 1.2, letterSpacing: domain ? '.02em' : undefined, maxWidth: w, overflowWrap: 'anywhere', textWrap: 'balance' }}>{name}</div>}
    </AbsoluteFill>
  );
};

const OUTRO_VIEWS: Record<OutroTemplate, View> = { 'recipe-cta': RecipeCta, 'paper-stamp': PaperStamp, 'recap-save': RecapSave, 'social-follow': SocialFollow, 'next-feature': NextFeature, 'clean-fade': CleanFade, 'minimal-slate': MinimalSlate };
export const Outro: React.FC<OutroProps> = (props) => { const View = OUTRO_VIEWS[props.cfg.template]; return <View {...props} />; };
