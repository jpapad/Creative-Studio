'use client';
import { useMemo } from 'react';
import { Thumbnail } from '@remotion/player';
import { AbsoluteFill, Img } from 'remotion';
import { FPS, type Storyboard } from '@/lib/schema';
import { SceneBadge } from '@/remotion/steps';
import type { Theme } from '@/remotion/theme';

export type StepThumbProps = { sb: Pick<Storyboard, 'scenes' | 'stepStyle'>; index: number; theme: Theme; image: string | null; focus?: string };
/** Μόνο η γωνία του κάδρου όπου κάθεται το badge, ώστε να διαβάζεται. */
const Corner: React.FC<StepThumbProps> = ({ sb, index, theme, image, focus }) => {
  const top = theme.portrait ? 230 : theme.preset.texture.letterbox ? 150 : 84;
  return <AbsoluteFill lang="el" style={{ background: theme.preset.colors.background, fontVariantNumeric: 'lining-nums' }}>
    {image && <Img src={image} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: focus, filter: 'brightness(.8)' }} />}
    <div style={{ position: 'absolute', left: -(theme.portrait ? 80 : 110) + 44, top: 60 - top, width: 1920, height: 1920 }}><SceneBadge sb={sb} index={index} theme={theme} /></div>
  </AbsoluteFill>;
};
export default function StepThumb(props: StepThumbProps) {
  const inputProps = useMemo(() => props, [props.sb, props.index, props.theme, props.image, props.focus]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Thumbnail component={Corner as React.FC<any>} inputProps={inputProps as any} frameToDisplay={60} durationInFrames={3 * FPS} fps={FPS} compositionWidth={760} compositionHeight={290} style={{ width: '100%', aspectRatio: '760/290' }} />;
}
