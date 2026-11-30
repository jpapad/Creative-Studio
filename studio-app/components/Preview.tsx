'use client';
import { useEffect, useMemo, useRef } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { dims, FPS, sceneStart, totalFrames } from '@/lib/schema';
import type { Asset, MusicTrack, Preset, Storyboard } from '@/lib/schema';
import { outroFrames, type BrandProps } from '@/lib/brand';
import { Video } from '@/remotion/Video';

export default function Preview({ storyboard, preset, assets, music, brand, seek }: { storyboard: Storyboard; preset: Preset; assets: Asset[]; music: MusicTrack | null; brand: BrandProps | null; seek: { index: number; n: number } | null }) {
  const ref = useRef<PlayerRef>(null);
  const inputProps = useMemo(() => ({ storyboard, preset, assets, music, brand }), [storyboard, preset, assets, music, brand]);
  const { width, height } = dims(storyboard.aspectRatio);
  const portrait = height > width;
  const sbRef = useRef(storyboard);
  useEffect(() => { sbRef.current = storyboard; });
  // Λίγο μέσα στη σκηνή, ώστε να έχουν μπει οι κάρτες και να φαίνεται το αποτέλεσμα.
  useEffect(() => { if (seek && sbRef.current.scenes[seek.index]) ref.current?.seekTo(sceneStart(sbRef.current, seek.index) + Math.min(45, Math.floor(sbRef.current.scenes[seek.index].durationInSeconds * FPS / 2))); }, [seek]);
  return (
    <div className="mx-auto overflow-hidden bg-black" style={{ width: portrait ? 'min(100%, calc((100vh - 400px) * 9 / 16))' : '100%', minWidth: portrait ? 200 : undefined }}>
      <Player ref={ref} component={Video} inputProps={inputProps} durationInFrames={totalFrames(storyboard) + outroFrames(brand)} fps={FPS} compositionWidth={width} compositionHeight={height} style={{ width: '100%', aspectRatio: `${width}/${height}` }} controls loop acknowledgeRemotionLicense numberOfSharedAudioTags={6} initialFrame={45 < totalFrames(storyboard) ? 45 : 0} errorFallback={({ error }) => <div className="p-6 text-brick">{error.message}</div>} />
    </div>
  );
}
