import React from 'react';
import { AbsoluteFill, Img, interpolate } from 'remotion';
import type { BrandProps } from '../lib/brand';
import type { IntroTemplate } from '../lib/bumper-catalog';
import { chapterLabel, metaBadges, teaserItems, type IntroConfig } from '../lib/bumpers';
import type { ObjectPosition } from '../lib/schema';
import { Badges, fit, GOLD, Grain, Logo, PaperCard, radiusOf, serifOf, useBumper } from './bumper-parts';
import { clamp, fam, on, rgba, type Theme } from './theme';

/** Πόσο επικαλύπτει την πρώτη σκηνή σβήνοντας, χωρίς να προσθέτει χρόνο. */
export const INTRO_TAIL = 10;
export type IntroProps = { cfg: IntroConfig; title: string; meta: string; ingredients: string[]; /** Το top badge της 1ης σκηνής. */ place: string | null; theme: Theme; brand: BrandProps | null; image: string | null; focus?: ObjectPosition };

const Photo: React.FC<{ src: string | null; focus?: string; theme: Theme; blur: number; scale: number }> = ({ src, focus, theme, blur, scale }) => {
  const { colors } = theme.preset;
  return <AbsoluteFill style={{ background: `linear-gradient(150deg, ${colors.scrim}, ${rgba(theme.accent, 0.55)}), ${colors.background}`, overflow: 'hidden' }}>{src && <Img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: focus, filter: blur ? `blur(${blur}px)` : undefined, transform: `scale(${scale})` }} />}</AbsoluteFill>;
};

type View = React.FC<IntroProps>;
/** Ό,τι μοιράζονται όλα τα templates. */
function useIntro({ cfg, title: own, meta, theme, brand, image, focus }: IntroProps) {
  const bumper = useBumper(), { rise, leave } = bumper;
  const { portrait, accent, preset } = theme;
  const title = cfg.title.trim() || own, subtitle = cfg.subtitle.trim();
  const badges = cfg.showMetaBadges ? metaBadges(meta) : [];
  const body = fam(preset.fonts.body), serif = serifOf(theme);
  const sub = (color: string, size: number, i: number) => subtitle && <div style={{ ...rise(i), fontFamily: body, fontSize: size, lineHeight: 1.3, color, textWrap: 'balance' }}>{subtitle}</div>;
  // Στο 9:16 μένει ελεύθερο ό,τι καλύπτουν τα κουμπιά των Reels/TikTok.
  const safe = portrait ? '200px 90px 300px' : '90px 150px';

  const exit: React.CSSProperties = { opacity: leave(INTRO_TAIL) };
  return { ...bumper, cfg, theme, brand, image, focus, portrait, accent, preset, title, subtitle, badges, body, serif, sub, safe, exit };
}

const LowerThird: View = (props) => {
  const { portrait, preset, accent, brand, theme, title, subtitle, badges, body, leave, pop, show, rise } = useIntro(props);
    const out = leave(12), width = portrait ? 860 : 980, inner = width - (brand?.logoUrl ? 290 : 120), s = Math.max(34, fit(title, preset.fonts.display, inner, portrait && !brand?.logoUrl ? 76 : 64, 3)), small = Math.min(32, s * 0.82);
    return (
      <AbsoluteFill>
        {/* Πάνω από τους υπότιτλους, ακόμη και στο μέγιστο μέγεθός τους. */}
        <div style={{ position: 'absolute', left: portrait ? 60 : 110, bottom: portrait ? 700 : 290, width: 'max-content', maxWidth: width, opacity: out, transform: `translateX(${(pop(0, { damping: 18, stiffness: 120 }) - 1) * 420 - (1 - out) * 80}px)` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 28, background: rgba(preset.colors.scrim, 0.86), color: '#fff', borderLeft: `12px solid ${accent}`, padding: '26px 40px 26px 34px', boxShadow: '0 12px 40px rgba(0,0,0,.35)' }}>
            <Logo brand={brand} ground="dark" w={120} h={90} style={{ opacity: show(2) }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: fam(preset.fonts.display), fontWeight: preset.fonts.displayWeight, fontSize: s, lineHeight: 1.12, overflowWrap: 'anywhere', textWrap: 'balance' }}>{title}</div>
              {subtitle && <div style={{ ...rise(2, 14), fontFamily: body, fontSize: small, lineHeight: 1.3, marginTop: 8, opacity: 0.9 * show(2) }}>{subtitle}</div>}
              {badges.length > 0 && <div style={{ marginTop: 16 }}><Badges items={badges} theme={theme} tone="dark" size={26} style={(i) => rise(3 + i, 12)} /></div>}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    );
};

const PaperStamp: View = (props) => {
  const { frame, total, portrait, preset, accent, brand, theme, image, focus, title, badges, serif, sub, safe, exit, pop, show, rise } = useIntro(props);
    const s = pop(0), w = portrait ? 880 : 1180, font = preset.card.variant === 'cardstock' ? preset.fonts.display : serif;
    return (
      <AbsoluteFill style={exit}>
        <Photo src={image} focus={focus} theme={theme} blur={10} scale={interpolate(frame, [0, total], [1.08, 1.14])} />
        <AbsoluteFill style={{ background: 'rgba(20,12,8,.34)', alignItems: 'center', justifyContent: 'center', padding: safe }}>
          <PaperCard style={{ width: w, padding: portrait ? '80px 70px' : '64px 90px', gap: 30, opacity: interpolate(s, [0, 0.25], [0, 1], clamp), transform: `translateY(${(1 - s) * -340}px) rotate(${-1.2 + (1 - s) * -9}deg) scale(${0.82 + s * 0.18})` }}>
            <Logo brand={brand} ground="light" w={portrait ? 360 : 340} h={portrait ? 190 : 130} style={{ opacity: show(2) }} />
            <div style={{ fontFamily: fam(font), fontSize: fit(title, font, w - 180, portrait ? 112 : 104, portrait ? 5 : 3), lineHeight: 1.12, textWrap: 'balance' }}>{title}</div>
            <div style={{ width: 170 * show(2), height: 5, background: accent, borderRadius: 3 }} />
            {sub(rgba('#1C1917', 0.78), 38, 3)}
            {badges.length > 0 && <Badges items={badges} theme={theme} tone="light" size={32} center style={(i) => rise(4 + i, 14)} />}
          </PaperCard>
        </AbsoluteFill>
      </AbsoluteFill>
    );
};

const FullscreenOpener: View = (props) => {
  const { portrait, preset, accent, brand, theme, title, badges, sub, safe, exit, pop, show, rise } = useIntro(props);
    const { colors } = preset;
    const bg = [colors.scrim, colors.background, colors.card].find((c) => on(c) === '#ffffff') ?? '#14110F', w = portrait ? 900 : 1500;
    const s = pop(0, { damping: 14, stiffness: 110 });
    return (
      <AbsoluteFill style={{ ...exit, background: `radial-gradient(ellipse at 50% 45%, ${rgba(accent, 0.42)}, transparent 70%), ${bg}`, color: '#fff', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: safe, gap: portrait ? 54 : 40 }}>
        <Logo brand={brand} ground="dark" w={portrait ? 620 : 560} h={portrait ? 400 : 260} style={{ opacity: interpolate(s, [0, 0.4], [0, 1], clamp), transform: `scale(${0.6 + s * 0.4})` }} />
        <div style={{ width: (portrait ? 300 : 420) * show(1), height: 4, background: accent }} />
        <div style={{ ...rise(2), fontFamily: fam(preset.fonts.display), fontWeight: preset.fonts.displayWeight, fontSize: fit(title, preset.fonts.display, w, brand?.logoUrl ? 96 : 140, portrait ? 5 : 3), lineHeight: 1.12, maxWidth: w, textWrap: 'balance' }}>{title}</div>
        {sub('rgba(255,255,255,.82)', 40, 3)}
        {badges.length > 0 && <Badges items={badges} theme={theme} tone="dark" size={34} center style={(i) => rise(4 + i, 14)} />}
      </AbsoluteFill>
    );
};

const EditorialReveal: View = (props) => {
  const { frame, total, portrait, preset, accent, brand, theme, image, focus, title, badges, serif, sub, safe, exit, show, rise } = useIntro(props);
  const w = portrait ? 900 : 1500, gold = preset.card.variant === 'editorial' ? GOLD : accent;
  return (
    <AbsoluteFill style={exit}>
      <Photo src={image} focus={focus} theme={theme} blur={interpolate(frame, [0, total], [26, 5])} scale={interpolate(frame, [0, total], [1.2, 1.05])} />
      <AbsoluteFill style={{ background: 'linear-gradient(to bottom, rgba(12,8,5,.45), rgba(12,8,5,.68))', color: '#fff', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: safe, gap: portrait ? 46 : 34 }}>
        <Logo brand={brand} ground="dark" w={portrait ? 460 : 420} h={portrait ? 230 : 150} style={rise(0, -30)} />
        <div style={{ ...rise(1), fontFamily: fam(serif), fontSize: fit(title, serif, w, portrait ? 128 : 138, portrait ? 5 : 3), lineHeight: 1.1, maxWidth: w, textWrap: 'balance', textShadow: '0 4px 40px rgba(0,0,0,.5)' }}>{title}</div>
        <div style={{ width: (portrait ? 420 : 560) * show(2, 22), height: 3, background: gold }} />
        {sub('rgba(255,255,255,.9)', 40, 3)}
        {badges.length > 0 && <Badges items={badges} theme={theme} tone="dark" size={portrait ? 38 : 34} center style={(i) => rise(4 + i, 14)} />}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Τα υλικά πέφτουν το ένα μετά το άλλο και μένουν, ώστε να διαβάζονται. Στα μισά παίρνει τη θέση τους ο τίτλος. */
const IngredientTeaser: View = (props) => {
  const { frame, total, portrait, preset, accent, brand, theme, image, focus, title, subtitle, badges, body, safe, exit } = useIntro(props);
  const items = teaserItems(props.cfg.subtitle, props.ingredients), w = portrait ? 880 : 1400;
  const cut = items.length ? Math.round(total * 0.52) : 0, step = (cut * 0.62) / Math.max(1, items.length);
  const at = (from: number, d: number) => interpolate(frame, [from, from + d], [0, 1], clamp);
  const out = cut ? at(cut - 4, 5) : 1, t = cut ? at(cut, 9) : at(0, 9), ease = 1 - (1 - t) ** 3, late = cut ? at(cut + 5, 8) : at(5, 8);
  const size = Math.min(...items.map((x) => fit(x, preset.fonts.display, w - 150, portrait ? 84 : 78, 2)), portrait ? 84 : 78);
  const { card, cardText, scrim } = preset.colors;
  return (
    <AbsoluteFill style={exit}>
      <Photo src={image} focus={focus} theme={theme} blur={6 + out * 10} scale={interpolate(frame, [0, total], [1.12, 1.2])} />
      <AbsoluteFill style={{ background: rgba(scrim, 0.34 + 0.3 * out) }} />
      {out < 1 && <AbsoluteFill style={{ opacity: 1 - out, transform: `scale(${1 - out * 0.08})`, padding: safe, alignItems: 'center', justifyContent: 'center', gap: portrait ? 28 : 20 }}>
        {items.map((x, i) => { const p = at(i * step, 6), e = 1 - (1 - p) ** 3; return (
          <div key={i} style={{ maxWidth: w, background: card, color: cardText, borderLeft: `12px solid ${accent}`, borderRadius: radiusOf(theme), padding: portrait ? '24px 48px' : '16px 44px', fontFamily: fam(preset.fonts.display), fontWeight: preset.fonts.displayWeight, fontSize: size, lineHeight: 1.16, textAlign: 'center', overflowWrap: 'anywhere', boxShadow: '0 10px 30px rgba(0,0,0,.3)', opacity: p, transform: `translateX(${(1 - e) * (i % 2 ? 160 : -160)}px) scale(${0.9 + e * 0.1})` }}>{x}</div>); })}
      </AbsoluteFill>}
      {t > 0 && <AbsoluteFill style={{ padding: safe, alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: '#fff', gap: portrait ? 44 : 32, opacity: ease }}>
        <Logo brand={brand} ground="dark" w={portrait ? 400 : 360} h={portrait ? 200 : 130} />
        <div style={{ fontFamily: fam(preset.fonts.display), fontWeight: preset.fonts.displayWeight, fontSize: fit(title, preset.fonts.display, w, portrait ? 136 : 144, portrait ? 5 : 3), lineHeight: 1.1, maxWidth: w, textWrap: 'balance', textShadow: '0 4px 36px rgba(0,0,0,.5)', transform: `scale(${1.14 - ease * 0.14})` }}>{title}</div>
        <div style={{ width: (portrait ? 260 : 340) * ease, height: 6, background: accent }} />
        {subtitle && !subtitle.includes('•') && <div style={{ fontFamily: body, fontSize: 40, lineHeight: 1.3, opacity: late, textWrap: 'balance' }}>{subtitle}</div>}
        {badges.length > 0 && <Badges items={badges} theme={theme} tone="dark" size={36} center style={() => ({ opacity: late })} />}
      </AbsoluteFill>}
    </AbsoluteFill>
  );
};

const StoryQuote: View = (props) => {
  const { frame, total, portrait, preset, accent, brand, theme, image, focus, title, subtitle, body, safe, exit, k } = useIntro(props);
  const bg = preset.colors.background, ink = on(bg), w = portrait ? 880 : 1360, font = preset.fonts.display;
  const fade = (from: number, d: number) => interpolate(frame, [from * k, (from + d) * k], [0, 1], clamp);
  const quote = subtitle && !/^[«"“]/.test(subtitle) ? `«${subtitle}»` : subtitle;
  return (
    <AbsoluteFill style={{ ...exit, background: bg }}>
      <AbsoluteFill><Photo src={image} focus={focus} theme={theme} blur={12} scale={interpolate(frame, [0, total], [1.06, 1.12])} /></AbsoluteFill>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, ${rgba(bg, 0.92)} 45%, ${rgba(bg, 0.74)} 120%)` }} />
      <Grain theme={theme} />
      <AbsoluteFill style={{ padding: safe, alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: ink, gap: portrait ? 52 : 40 }}>
        <Logo brand={brand} ground={ink === '#ffffff' ? 'dark' : 'light'} w={portrait ? 360 : 320} h={portrait ? 180 : 110} style={{ opacity: fade(0, 24) }} />
        <div style={{ opacity: fade(4, 30), fontFamily: fam(font), fontWeight: preset.fonts.displayWeight, fontStyle: 'normal', fontSize: fit(quote || title, font, w, quote ? (portrait ? 84 : 80) : 128, portrait ? 8 : 5), lineHeight: 1.28, maxWidth: w, textWrap: 'balance', overflowWrap: 'anywhere' }}>{quote || title}</div>
        <div style={{ width: (portrait ? 260 : 320) * fade(16, 30), height: 2, background: accent }} />
        {quote && <div style={{ opacity: 0.85 * fade(26, 24), fontFamily: body, fontWeight: 600, fontSize: Math.min(40, fit(title, preset.fonts.body, w, 40, 3)), lineHeight: 1.3, maxWidth: w, textWrap: 'balance' }}>{title}</div>}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const ChapterSlate: View = (props) => {
  const { frame, total, portrait, preset, accent, brand, theme, image, focus, title, body, k, leave } = useIntro(props);
  const label = chapterLabel(props.cfg.subtitle, props.place), w = portrait ? 880 : 1440, stack = portrait && label.join('').length > 24, font = preset.fonts.display, { scrim } = preset.colors;
  const fade = (from: number, d: number) => { const p = interpolate(frame, [from * k, (from + d) * k], [0, 1], clamp); return 1 - (1 - p) ** 3; };
  // Οι μπάρες ανοίγουν στην έξοδο και αποκαλύπτουν τη σκηνή.
  const gone = leave(INTRO_TAIL), bar = portrait ? 150 : 104;
  return (
    <AbsoluteFill style={{ opacity: gone }}>
      <AbsoluteFill style={{ filter: 'saturate(.6) brightness(.9)' }}><Photo src={image} focus={focus} theme={theme} blur={3} scale={interpolate(frame, [0, total], [1.04, 1.12])} /></AbsoluteFill>
      <AbsoluteFill style={{ background: `linear-gradient(to right, ${rgba(scrim, 0.8)}, ${rgba(scrim, portrait ? 0.62 : 0.3)})` }} />
      <Grain theme={theme} />
      <AbsoluteFill style={{ padding: portrait ? '250px 100px 320px' : '140px 170px', color: '#fff', justifyContent: 'center', alignItems: 'flex-start', gap: portrait ? 40 : 30 }}>
        {label.length > 0 && <div style={{ opacity: fade(6, 22), display: 'flex', flexDirection: stack ? 'column' : 'row', flexWrap: stack ? 'nowrap' : 'wrap', alignItems: stack ? 'flex-start' : 'center', columnGap: 24, rowGap: 8, fontFamily: body, fontWeight: 600, fontSize: portrait ? 38 : 34, letterSpacing: '.1em', lineHeight: 1.3 }}>
          {label.map((x, i) => <React.Fragment key={i}>{i > 0 && !stack && <span style={{ width: 2, height: '1em', background: accent }} />}<span style={{ maxWidth: '100%', overflowWrap: 'anywhere' }}>{x.toLocaleUpperCase('el')}</span></React.Fragment>)}
        </div>}
        <div style={{ width: w * fade(0, 46), height: 2, background: accent }} />
        <div style={{ opacity: fade(14, 26), transform: `translateX(${(1 - fade(14, 30)) * -24}px)`, fontFamily: fam(font), fontWeight: preset.fonts.displayWeight, fontSize: fit(title, font, w, portrait ? 116 : 124, portrait ? 6 : 3), lineHeight: 1.12, maxWidth: w, textWrap: 'balance' }}>{title}</div>
        <Logo brand={brand} ground="dark" w={portrait ? 280 : 240} h={portrait ? 130 : 84} style={{ opacity: 0.9 * fade(26, 20), marginTop: 16 }} />
      </AbsoluteFill>
      {[{ top: 0 }, { bottom: 0 }].map((side, i) => <div key={i} style={{ position: 'absolute', left: 0, right: 0, ...side, height: bar * gone, background: '#000' }} />)}
    </AbsoluteFill>
  );
};

const INTRO_VIEWS: Record<IntroTemplate, View> = { 'editorial-reveal': EditorialReveal, 'paper-stamp': PaperStamp, 'lower-third': LowerThird, 'ingredient-teaser': IngredientTeaser, 'fullscreen-opener': FullscreenOpener, 'story-quote': StoryQuote, 'chapter-slate': ChapterSlate };
export const Intro: React.FC<IntroProps> = (props) => { const View = INTRO_VIEWS[props.cfg.template]; return <View {...props} />; };
