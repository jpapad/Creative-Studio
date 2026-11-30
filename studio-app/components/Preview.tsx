'use client';
import { useEffect, useMemo, useRef } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { dims, FPS, sceneStart } from '@/lib/schema';
import type { Asset, MusicTrack, Preset, Storyboard } from '@/lib/schema';
import type { BrandProps } from '@/lib/brand';
import { timeline } from '@/lib/timeline';
import { Video } from '@/remotion/Video';

export default function Preview({ storyboard, preset, assets, music, brand, sfx, seek }: { storyboard: Storyboard; preset: Preset; assets: Asset[]; music: MusicTrack | null; brand: BrandProps | null; sfx: Record<string, string>; seek: { index: number; n: number; at?: 'intro' | 'outro' } | null }) {
  const ref = useRef<PlayerRef>(null);
  const inputProps = useMemo(() => ({ storyboard, preset, assets, music, brand, sfx }), [storyboard, preset, assets, music, brand, sfx]);
  const tl = timeline(storyboard, brand?.brand);
  const { width, height } = dims(storyboard.aspectRatio);
  const portrait = height > width;
  const sbRef = useRef(storyboard), tlRef = useRef(tl);
  useEffect(() => { sbRef.current = storyboard; tlRef.current = tl; });
  // Λίγο μέσα στη σκηνή, ώστε να έχουν μπει οι κάρτες και να φαίνεται το αποτέλεσμα.
  useEffect(() => {
    if (!seek?.at || !ref.current) return;
    ref.current.seekTo(seek.at === 'intro' ? 0 : tlRef.current.introFrames + tlRef.current.body);
    ref.current.play();
  }, [seek]);
  useEffect(() => { if (seek && !seek.at && sbRef.current.scenes[seek.index]) ref.current?.seekTo(tlRef.current.introFrames + sceneStart(sbRef.current, seek.index) + Math.min(45, Math.floor(sbRef.current.scenes[seek.index].durationInSeconds * FPS / 2))); }, [seek]);
  return (
    <div className="mx-auto overflow-hidden bg-black" style={{ width: portrait ? 'min(100%, calc((100vh - 400px) * 9 / 16))' : '100%', minWidth: portrait ? 200 : undefined }}>
      <Player ref={ref} component={Video} inputProps={inputProps} durationInFrames={tl.total} fps={FPS} compositionWidth={width} compositionHeight={height} style={{ width: '100%', aspectRatio: `${width}/${height}` }} controls loop acknowledgeRemotionLicense numberOfSharedAudioTags={8} initialFrame={45 < tl.total ? 45 : 0} errorFallback={({ error }) => <div className="p-6 text-brick">{error.message}</div>} />
    </div>
  );
}
