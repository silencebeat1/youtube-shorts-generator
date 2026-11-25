import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { SceneVisual } from './SceneVisual';
import type { TimelineData, TimelineScene } from './types';

interface Props {
  timeline: TimelineData;
}

const FONT_FAMILY =
  '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';

const TelopOverlay: React.FC<{ scene: TimelineScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 160 },
  });

  const lines = scene.telop.split('\n');
  const highlight = scene.highlight || '';

  return (
    <>
      {/* 上部セクションバッジ（YouTube上部UIを避けて配置） */}
      {scene.badge && (
        <div
          style={{
            position: 'absolute',
            top: 135,
            left: 60,
            padding: '12px 28px',
            borderRadius: 14,
            backgroundColor: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(56, 189, 248, 0.75)',
            color: '#38bdf8',
            fontSize: 32,
            fontWeight: 900,
            letterSpacing: 1.5,
            fontFamily: FONT_FAMILY,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
          }}
        >
          {scene.badge}
        </div>
      )}

      {/* 下部テロップ（YouTube Shorts 下部UI 360px・右側UI 130px のセーフゾーンを確保） */}
      <div
        style={{
          position: 'absolute',
          bottom: 370,
          left: 52,
          right: 130,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `translateY(${interpolate(pop, [0, 1], [18, 0])}px)`,
          opacity: interpolate(pop, [0, 1], [0, 1]),
        }}
      >
        <div
          style={{
            width: '100%',
            padding: '24px 30px',
            borderRadius: 22,
            backgroundColor: 'rgba(6, 13, 26, 0.86)',
            border: '2px solid rgba(255, 255, 255, 0.16)',
            boxShadow: '0 14px 40px rgba(0, 0, 0, 0.6)',
            textAlign: 'center',
            fontFamily: FONT_FAMILY,
          }}
        >
          {lines.map((line, idx) => (
            <div
              key={idx}
              style={{
                fontSize: 44,
                lineHeight: 1.38,
                fontWeight: 900,
                color: '#ffffff',
                textShadow: '0 4px 14px rgba(0, 0, 0, 0.95)',
              }}
            >
              {highlight && line.includes(highlight)
                ? line.split(highlight).map((part, pIdx, arr) => (
                    <React.Fragment key={pIdx}>
                      {part}
                      {pIdx < arr.length - 1 && (
                        <span style={{ color: '#fbbf24' }}>{highlight}</span>
                      )}
                    </React.Fragment>
                  ))
                : line}
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

export const ShortsVideo: React.FC<Props> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const totalFrames = Math.max(1, timeline.meta.total_frames);
  const progressPct = Math.min(100, (frame / totalFrames) * 100);

  return (
    <AbsoluteFill style={{ backgroundColor: '#060d1a', fontFamily: FONT_FAMILY }}>
      {timeline.scenes.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.start_frame}
          durationInFrames={scene.duration_frames}
        >
          <SceneVisual scene={scene} />
          <TelopOverlay scene={scene} />
          <Audio src={staticFile(scene.audio_file)} />
        </Sequence>
      ))}

      {/* 最上部の全体進捗バー */}
      <div
        style={{
          position: 'absolute',
          top: 96,
          left: 52,
          right: 52,
          height: 8,
          borderRadius: 4,
          backgroundColor: 'rgba(255, 255, 255, 0.18)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${progressPct}%`,
            height: '100%',
            background: 'linear-gradient(90deg, #22d3ee, #38bdf8, #fbbf24)',
          }}
        />
      </div>

      {/* 右下の控えめな免責・音声クレジット表記 */}
      <div
        style={{
          position: 'absolute',
          bottom: 318,
          left: 52,
          color: 'rgba(203, 213, 225, 0.72)',
          fontSize: 20,
          fontWeight: 600,
          fontFamily: FONT_FAMILY,
        }}
      >
        ※一般的な構造解説です｜VOICEVOX:{timeline.meta.speaker_name}
      </div>
    </AbsoluteFill>
  );
};
