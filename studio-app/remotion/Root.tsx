import { Composition } from 'remotion';
import { dims, FPS } from '../lib/schema';
import { timeline } from '../lib/timeline';
import { Video, type VideoProps } from './Video';

export const Root = () => (
  <Composition
    id="Studio"
    component={Video as React.FC<any>}
    width={1920} height={1080} fps={FPS} durationInFrames={1}
    defaultProps={{} as any}
    calculateMetadata={({ props }) => {
      const { storyboard, brand } = props as unknown as VideoProps;
      return storyboard ? { ...dims(storyboard.aspectRatio), durationInFrames: timeline(storyboard, brand?.brand).total } : {};
    }}
  />
);
