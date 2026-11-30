'use client';
import { useMemo } from 'react';
import { Thumbnail } from '@remotion/player';
import { AbsoluteFill, Img } from 'remotion';
import { introMeta } from '@/lib/bumper-catalog';
import { FPS, dims } from '@/lib/schema';
import { Intro, type IntroProps } from '@/remotion/Intro';
import { Outro, type OutroProps } from '@/remotion/Outro';

export type ThumbProps = { kind: 'intro'; props: IntroProps } | { kind: 'outro'; props: OutroProps };
const Scene: React.FC<ThumbProps> = (p) => p.kind === 'outro' ? <Outro {...p.props} /> : <AbsoluteFill style={{ background: p.props.theme.preset.colors.background }}>{introMeta(p.props.cfg.template).overlay && p.props.image && <Img src={p.props.image} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: p.props.focus }} />}<Intro {...p.props} /></AbsoluteFill>;

/** Το ίδιο component με το βίντεο, παγωμένο στη μέση. */
export default function BumperThumb({ item }: { item: ThumbProps }) {
  const { width, height } = dims(item.props.theme.portrait ? '9:16' : '16:9');
  const inputProps = useMemo(() => item, [item]);
  return <Thumbnail component={Scene as React.FC<any>} inputProps={inputProps as any} frameToDisplay={item.kind === 'intro' && item.props.cfg.template === 'ingredient-teaser' ? 54 : 60} durationInFrames={4 * FPS} fps={FPS} compositionWidth={width} compositionHeight={height} style={{ width: '100%', aspectRatio: `${width}/${height}` }} />;
}
