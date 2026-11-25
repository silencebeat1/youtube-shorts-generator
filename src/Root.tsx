import React from 'react';
import { Composition } from 'remotion';
import timelineJson from '../public/timeline.json';
import { ShortsVideo } from './ShortsVideo';
import type { TimelineData } from './types';

const timeline = timelineJson as unknown as TimelineData;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="StudlessTireShorts"
      component={ShortsVideo}
      durationInFrames={Math.max(1, timeline.meta.total_frames)}
      fps={timeline.meta.fps || 30}
      width={timeline.meta.width || 1080}
      height={timeline.meta.height || 1920}
      defaultProps={{ timeline }}
    />
  );
};
