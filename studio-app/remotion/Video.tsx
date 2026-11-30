import React, { useEffect, useMemo, useState } from 'react';
import { AbsoluteFill, Easing, Html5Audio, Img, interpolate, Loop, Sequence, useCurrentFrame, useDelayRender, useVideoConfig } from 'remotion';
import { FPS, pad, sceneFrames, sceneStart } from '../lib/schema';
import type { Asset, Motion, Preset, Scene, Storyboard } from '../lib/schema';
import { captionPosition, subtitleStyle } from '../lib/subtitle';
import { musicVolume } from '../lib/music';
import type { BrandProps } from '../lib/brand';
import { badgeSpace } from '../lib/steps';
import { timeline } from '../lib/timeline';
import { Watermark, watermarkBox } from './brand';
import { SERIF } from './bumper-parts';
import { Intro, INTRO_TAIL } from './Intro';
import { Outro } from './Outro';
import { Captions } from './captions';
import { EndCard, ListCard, TitleCard } from './cards';
import { SceneBadge } from './steps';
import { loadFonts } from './fonts';
import { clamp, fam, FILM, on, PAPER, rgba, type Theme } from './theme';

export type VideoProps = { storyboard: Storyboard; preset: Preset; assets: Asset[]; music?: { url: string; durationInSeconds: number } | null; brand?: BrandProps | null; /** Αρχείο → URL για τα ηχητικά εφέ. */ sfx?: Record<string, string> };
/** Έως 4 δευτ. ανά εφέ: μακρύτερα αρχεία κόβονται. */
const SFX_FRAMES = 4 * FPS;
const EASE = { linear: Easing.linear, 'ease-out': Easing.out(Easing.cubic), 'ease-in-out': Easing.inOut(Easing.sin) };

function kenBurns(motion: Motion, p: number, k: number) {
  const big = 1 + k, t = (a: number, b: number) => a + (b - a) * p, shift = (k / (2 * big)) * 100;
  switch (motion) {
    case 'zoom-in': return `scale(${t(1, big)})`;
    case 'zoom-out': return `scale(${t(big, 1)})`;
    case 'pan-left': return `scale(${big}) translateX(${t(shift, -shift)}%)`;
    case 'pan-right': return `scale(${big}) translateX(${t(-shift, shift)}%)`;
    case 'pan-up': return `scale(${big}) translateY(${t(shift, -shift)}%)`;
    case 'pan-down': return `scale(${big}) translateY(${t(-shift, shift)}%)`;
    case 'drift': return `scale(${t(1 + k * 0.5, big)}) translate(${t(-shift, shift) * 0.4}%, ${t(shift, -shift) * 0.4}%)`;
    default: return 'none';
  }
}

const Picture: React.FC<{ scene: Scene; index: number; src: string | null; frames: number; theme: Theme }> = ({ scene, index, src, frames, theme }) => {
  const frame = useCurrentFrame();
  const { colors, fonts, motion, texture } = theme.preset;
  const [broken, setBroken] = useState<string | null>(null);
  const p = interpolate(frame, [0, Math.max(1, frames - 1)], [0, 1], { ...clamp, easing: EASE[motion.easing] });
  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: colors.background }}>
      <AbsoluteFill style={{ transformOrigin: scene.motion.startsWith('zoom') ? scene.objectPosition : undefined, transform: kenBurns(scene.motion, p, motion.intensity), filter: texture.filter }}>
        {src && broken !== src ? (
          <Img src={src} onError={() => setBroken(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: scene.objectPosition }} />
        ) : (
          <AbsoluteFill style={{ background: `linear-gradient(150deg, ${colors.background}, ${rgba(theme.accent, 0.55)})`, alignItems: 'center', justifyContent: 'center', color: on(colors.background), fontFamily: fam(fonts.display), fontSize: 260 }}>
            <span style={{ opacity: 0.16 }}>{pad(index + 1)}</span>
          </AbsoluteFill>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Υφή πάνω από όλη τη σκηνή, μαζί με τις κάρτες. */
const Texture: React.FC<{ theme: Theme }> = ({ theme }) => {
  const frame = useCurrentFrame();
  const { texture, colors } = theme.preset;
  const step = Math.floor(frame / 2);
  const bar: React.CSSProperties = { position: 'absolute', left: 0, right: 0, height: theme.portrait ? 150 : 104, background: '#000' };
  const warm = theme.preset.card.variant === 'parchment';
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {texture.type === 'paper' && <AbsoluteFill style={{ backgroundImage: PAPER, backgroundSize: '600px 600px', opacity: texture.opacity, mixBlendMode: 'soft-light' }} />}
      {texture.type === 'film' && <AbsoluteFill style={{ backgroundImage: FILM, backgroundPosition: `${(step * 157) % 420}px ${(step * 263) % 420}px`, opacity: texture.opacity }} />}
      {warm && <AbsoluteFill style={{ background: rgba(colors.accent, 0.05 + 0.015 * Math.sin(frame / 5) * Math.sin(frame / 17)), mixBlendMode: 'screen' }} />}
      {texture.letterbox && <><div style={{ ...bar, top: 0 }} /><div style={{ ...bar, bottom: 0 }} /></>}
    </AbsoluteFill>
  );
};

const SceneView: React.FC<{ sb: Storyboard; scene: Scene; index: number; asset: Asset; tail: number; hasIntro: boolean; theme: Theme }> = ({ sb, scene, index, asset, tail, hasIntro, theme }) => {
  const frame = useCurrentFrame();
  const { width } = useVideoConfig();
  const { transition, texture, colors, rules, captions } = theme.preset;
  const frames = sceneFrames(scene);
  const last = index === sb.scenes.length - 1;
  const tIn = index ? Math.min(Math.round(transition.seconds * FPS), Math.floor(frames / 2)) : 0;
  const p = tIn ? interpolate(frame, [0, tIn], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 1;
  const enter: React.CSSProperties = transition.type === 'fade' ? { opacity: p } : transition.type === 'slide' ? { transform: `translateX(${(1 - p) * width}px)` } : {};
  const half = Math.max(1, Math.min(Math.round((transition.seconds * FPS) / 2), Math.floor(frames / 3)));
  const dip = transition.type !== 'dip' ? 0 : Math.max(index ? interpolate(frame, [0, half], [1, 0], clamp) : 0, !last ? interpolate(frame, [frames - half, frames], [0, 1], clamp) : 0);
  // Και χωρίς endCard στο JSON, το product-ad κλείνει πάντα με CTA.
  const endCard = scene.endCard ?? (rules.requireEndCard && last ? { headline: sb.title, subline: '', cta: '' } : null);
  // Με intro ο τίτλος έχει ήδη φανεί (ή φαίνεται τώρα στο lower third).
  const showTitle = !hasIntro && index === 0 && !scene.listCard && !endCard;
  // Όπου οι υπότιτλοι έχουν δικό τους φόντο, δεν σκουραίνουμε την εικόνα.
  const { subtitle } = theme;
  const at = captionPosition(subtitle, scene, showTitle), light = on(subtitle.textColor) === '#15120f', bare = subtitle.styleMode !== 'box' && light;
  const scrim = captions.background && !bare ? 0 : showTitle ? 0.82 : bare && at === 'bottom' ? 0.66 : 0;
  const from = theme.portrait ? (showTitle ? '35%' : '58%') : showTitle ? '30%' : '66%';
  return (
    <AbsoluteFill style={enter}>
      <Picture scene={scene} index={index} src={asset?.image ?? null} frames={frames + tail} theme={theme} />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent ${texture.vignette > 0.6 ? 28 : 45}%, ${rgba('#000000', texture.vignette)} 112%)` }} />
      <AbsoluteFill style={{ background: `linear-gradient(to bottom, transparent ${from}, ${rgba(colors.scrim, scrim)} 100%)` }} />
      {bare && at === 'top' && <AbsoluteFill style={{ background: `linear-gradient(to top, transparent 62%, ${rgba(colors.scrim, 0.6)} 100%)` }} />}
      {bare && at === 'center' && <AbsoluteFill style={{ background: `linear-gradient(to bottom, transparent 32%, ${rgba(colors.scrim, 0.42)} 50%, transparent 68%)` }} />}
      {frame < frames && (
        <>
          {showTitle && <TitleCard sb={sb} theme={theme} />}
          {scene.listCard && <ListCard title={scene.listCard.title} items={scene.listCard.items.length ? scene.listCard.items : sb.ingredients} theme={theme} />}
          {endCard && <EndCard card={endCard} theme={theme} />}
          <SceneBadge sb={sb} index={index} theme={theme} />
        </>
      )}
      <AbsoluteFill style={{ background: '#000', opacity: dip }} />
    </AbsoluteFill>
  );
};

export const Video: React.FC<VideoProps> = ({ storyboard, preset, assets, music, brand, sfx }) => {
  const { delayRender, continueRender } = useDelayRender();
  const { fonts, captions } = preset;
  const tl = timeline(storyboard, brand?.brand), { introFrames, body: end, outroFrames: outro } = tl;
  const serifFont = tl.intro.enabled || tl.outro.enabled;
  const { fontFamily, fontWeight } = subtitleStyle(storyboard, preset);
  const captionFont = fontFamily ?? fonts.caption, captionWeight = fontWeight ?? captions.weight;
  const [handle] = useState(() => delayRender('fonts'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const done = () => { if (live) { setReady(true); continueRender(handle); } };
    loadFonts([...new Set([fonts.display, fonts.body, fonts.caption, captionFont, ...(serifFont ? [SERIF] : [])])], [...new Set([fonts.displayWeight, captions.weight, captionWeight, 400, 500, 600, 700, 800])]).then(done, done);
    return () => { live = false; };
  }, [handle, continueRender, fonts.display, fonts.body, fonts.caption, fonts.displayWeight, captions.weight, captionFont, captionWeight, serifFont]);

  const volume = useMemo(() => musicVolume(storyboard, storyboard.music?.volume ?? 0, (i) => !!assets[i]?.audio, outro, introFrames), [storyboard, assets, outro, introFrames]);
  const theme: Theme = { preset, accent: storyboard.accentColor, portrait: storyboard.aspectRatio === '9:16', subtitle: subtitleStyle(storyboard, preset) };
  if (brand?.brand.watermark.enabled && brand.logoUrl && brand.brand.watermark.corner === 'top-right') { const b = watermarkBox(preset, theme.portrait); theme.reserveTop = b.top + b.height + 24; }
  const tail = ['fade', 'slide'].includes(preset.transition.type) ? Math.round(preset.transition.seconds * FPS) : 0;
  const first = assets.findIndex((a) => a?.image), last = assets.findLastIndex((a) => a?.image);
  const intro = tl.intro.enabled && <Intro cfg={tl.intro} title={storyboard.title} meta={storyboard.meta} ingredients={storyboard.ingredients} place={storyboard.scenes[0]?.topBadge ?? null} theme={theme} brand={brand ?? null} image={assets[first]?.image ?? null} focus={storyboard.scenes[first]?.objectPosition} />;
  return (
    <AbsoluteFill lang="el" style={{ background: preset.colors.background, fontVariantNumeric: 'lining-nums', visibility: ready ? 'visible' : 'hidden' }}>
      <Sequence from={introFrames} layout="none" name="scenes">
      {storyboard.scenes.map((scene, i) => {
        const frames = sceneFrames(scene), from = sceneStart(storyboard, i);
        const next = storyboard.scenes[i + 1];
        const t = next ? Math.min(tail, Math.floor(sceneFrames(next) / 2)) : outro ? 14 : 0;
        return (
          <Sequence key={scene.id} from={from} durationInFrames={frames + t} name={`${pad(i + 1)} ${scene.topBadge ?? ''}`}>
            <SceneView sb={storyboard} scene={scene} index={i} asset={assets[i]} tail={t} hasIntro={tl.intro.enabled} theme={theme} />
          </Sequence>
        );
      })}
      </Sequence>
      <Texture theme={theme} />
      {brand && <Sequence from={introFrames} durationInFrames={end} layout="none" name="watermark"><Watermark brand={brand} theme={theme} /></Sequence>}
      {tl.overlayFrames > 0 && <Sequence durationInFrames={tl.overlayFrames} name="intro">{intro}</Sequence>}
      {introFrames > 0 && <Sequence durationInFrames={introFrames + INTRO_TAIL} name="intro">{intro}</Sequence>}
      {outro > 0 && <Sequence from={introFrames + end} durationInFrames={outro} name="outro"><Outro cfg={tl.outro} title={storyboard.title} meta={storyboard.meta} ingredients={storyboard.ingredients} listTitle={storyboard.scenes.find((s) => s.listCard)?.listCard?.title} theme={theme} brand={brand ?? null} image={assets[last]?.image ?? null} focus={storyboard.scenes[last]?.objectPosition} /></Sequence>}
      {tl.intro.enabled && sfx?.[tl.intro.sfx] && <Sequence durationInFrames={SFX_FRAMES} layout="none" name="sfx intro"><Html5Audio src={sfx[tl.intro.sfx]} volume={0.6} /></Sequence>}
      {outro > 0 && sfx?.[tl.outro.sfx] && <Sequence from={introFrames + end} durationInFrames={SFX_FRAMES} layout="none" name="sfx outro"><Html5Audio src={sfx[tl.outro.sfx]} volume={0.6} /></Sequence>}
      {music && storyboard.music && (
        <Loop key={music.url} durationInFrames={Math.max(1, Math.floor(music.durationInSeconds * FPS))} layout="none" name="music">
          <Html5Audio src={music.url} volume={volume} loopVolumeCurveBehavior="extend" />
        </Loop>
      )}
      {storyboard.scenes.map((scene, i) => (
        <Sequence key={scene.id} from={introFrames + sceneStart(storyboard, i)} durationInFrames={sceneFrames(scene)} layout="none" name={`caption ${pad(i + 1)}`}>
          <Captions scene={scene} badge={badgeSpace(storyboard, i, theme.portrait)} isTitle={i === 0} theme={theme} />
          {assets[i]?.audio && <Html5Audio key={assets[i].audio!} src={assets[i].audio!} />}
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
