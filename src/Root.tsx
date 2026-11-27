import React from 'react';
import { Composition } from 'remotion';
import timelineJson from '../public/timeline.json';
import { LongVideo } from './LongVideo';
import { ShortsVideo } from './ShortsVideo';
import type { TimelineData } from './types';

const timeline = timelineJson as unknown as TimelineData;

export const RemotionRoot: React.FC = () => {
  const frames = Math.max(1, timeline.meta.total_frames);
  const fps = timeline.meta.fps || 30;

  return (
    <>
      <Composition
        id="StudlessTireShorts"
        component={ShortsVideo}
        durationInFrames={frames}
        fps={fps}
        width={1080}
        height={1920}
        defaultProps={{ timeline }}
      />
      <Composition
        id="LongExplainerVideo"
        component={LongVideo}
        durationInFrames={frames}
        fps={fps}
        width={1920}
        height={1080}
        defaultProps={{ timeline }}
      />
    </>
  );
};
