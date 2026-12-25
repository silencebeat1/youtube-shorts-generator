import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import type { TimelineData, TimelineScene } from './types';

interface Props {
  timeline: TimelineData;
}

const FONT_FAMILY =
  '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';

const renderHighlightedTelop = (telop: string, highlight?: string) => {
  if (!highlight || !telop.includes(highlight)) {
    return <span>{telop}</span>;
  }
  const parts = telop.split(highlight);
  return (
    <>
      {parts.map((part, idx) => (
        <React.Fragment key={idx}>
          <span>{part}</span>
          {idx < parts.length - 1 && (
            <span style={{ color: '#fde047' }}>{highlight}</span>
          )}
        </React.Fragment>
      ))}
    </>
  );
};

export const AhaQuizShorts: React.FC<Props> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const fps = timeline.meta.fps || 30;
  const firstScene = timeline.scenes[0];
  const beforeImg = firstScene?.image || 'images/mystery/bg_night_cafe.jpg';
  const afterImg =
    firstScene?.foreground_image || 'images/mystery/bg_night_cafe_aha_after.jpg';

  // Find morph window (all scenes before aha_reveal)
  const revealScene = timeline.scenes.find((s) => s.stage === 'aha_reveal');
  const morphEndFrame = revealScene
    ? revealScene.start_frame
    : Math.max(1, timeline.meta.total_frames - fps * 10);

  const isRevealPhase = frame >= morphEndFrame;
  const morphProgress = interpolate(frame, [fps * 2, morphEndFrame], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // During reveal phase, blink every 10 frames (~0.33s) between before & after
  const blinkShowAfter = isRevealPhase ? Math.floor((frame - morphEndFrame) / 10) % 2 === 1 : false;
  const afterOpacity = isRevealPhase ? (blinkShowAfter ? 1 : 0) : morphProgress;

  const remainingSec = Math.max(0, Math.ceil((morphEndFrame - frame) / fps));

  return (
    <AbsoluteFill style={{ backgroundColor: '#090d16', fontFamily: FONT_FAMILY, overflow: 'hidden' }}>
      <Audio src={staticFile('audio/bgm_mystery.mp3')} volume={0.08} loop />

      {/* Base "Before" image (100% static so there is zero camera jitter) */}
      <Img
        src={staticFile(beforeImg)}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
        }}
      />

      {/* Overlay "After" image fading in smoothly 0 -> 1 */}
      <Img
        src={staticFile(afterImg)}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: afterOpacity,
        }}
      />

      {/* Subtle top & bottom gradient for text readability */}
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(4,8,18,0.72) 0%, rgba(4,8,18,0.05) 22%, rgba(4,8,18,0.05) 62%, rgba(4,8,18,0.82) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Top header + Countdown timer */}
      <div
        style={{
          position: 'absolute',
          top: 118,
          left: 34,
          right: 34,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 30,
        }}
      >
        <div
          style={{
            padding: '10px 22px',
            borderRadius: 999,
            backgroundColor: 'rgba(15, 23, 42, 0.85)',
            border: '2px solid rgba(250, 204, 21, 0.78)',
            color: '#fde047',
            fontSize: 30,
            fontWeight: 900,
          }}
        >
          {timeline.meta.series_header || '1分脳トレ・アハ体験'}
        </div>

        {!isRevealPhase ? (
          <div
            style={{
              padding: '10px 24px',
              borderRadius: 999,
              backgroundColor: remainingSec <= 5 ? 'rgba(220, 38, 38, 0.9)' : 'rgba(15, 23, 42, 0.85)',
              border: '2px solid rgba(255,255,255,0.6)',
              color: '#ffffff',
              fontSize: 32,
              fontWeight: 900,
            }}
          >
            あと {remainingSec} 秒
          </div>
        ) : (
          <div
            style={{
              padding: '10px 24px',
              borderRadius: 999,
              backgroundColor: 'rgba(22, 163, 74, 0.92)',
              border: '2px solid #86efac',
              color: '#ffffff',
              fontSize: 30,
              fontWeight: 900,
            }}
          >
            正解発表！
          </div>
        )}
      </div>

      {/* Reveal highlight box over the changed region */}
      {isRevealPhase && (() => {
        let box = [58, 21, 15, 24];
        const raw = revealScene?.sub_text || '';
        if (raw.startsWith('box:')) {
          const parsed = raw.slice(4).split(',').map((n) => Number(n.trim()));
          if (parsed.length === 4 && parsed.every((n) => !Number.isNaN(n))) {
            box = parsed;
          }
        }
        return (
          <div
            style={{
              position: 'absolute',
              left: `${box[0]}%`,
              top: `${box[1]}%`,
              width: `${box[2]}%`,
              height: `${box[3]}%`,
              border: '7px solid #ef4444',
              borderRadius: 20,
              boxShadow: '0 0 28px rgba(239, 68, 68, 0.85)',
              zIndex: 25,
            }}
          >
          <div
            style={{
              position: 'absolute',
              top: -54,
              left: '50%',
              transform: 'translateX(-50%)',
              whiteSpace: 'nowrap',
              backgroundColor: '#ef4444',
              color: '#ffffff',
              fontSize: 28,
              fontWeight: 900,
              padding: '6px 18px',
              borderRadius: 999,
            }}
          >
            ここが変化！
          </div>
        </div>
        );
      })()}

      {/* Scene audio & subtitles */}
      {timeline.scenes.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.start_frame}
          durationInFrames={scene.duration_frames}
        >
          {scene.audio_file && <Audio src={staticFile(scene.audio_file)} volume={1.0} />}
          <AhaSceneOverlay scene={scene} />
        </Sequence>
      ))}

      {/* 冒頭0.1秒（3フレーム）専用サムネイルカバー */}
      {frame < 3 && (
        <AbsoluteFill style={{ zIndex: 60 }}>
          <Img
            src={staticFile(beforeImg)}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <AbsoluteFill
            style={{
              background:
                'linear-gradient(180deg, rgba(4,8,20,0.82) 0%, rgba(4,8,20,0.08) 38%, rgba(4,8,20,0.08) 65%, rgba(4,8,20,0.86) 100%)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: 150,
              left: 0,
              right: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 24,
            }}
          >
            <div
              style={{
                padding: '12px 34px',
                borderRadius: 999,
                backgroundColor: '#dc2626',
                border: '4px solid #fde047',
                color: '#ffffff',
                fontSize: 42,
                fontWeight: 900,
              }}
            >
              【1分脳トレ】アハ体験
            </div>
            <div
              style={{
                color: '#ffffff',
                fontSize: 78,
                fontWeight: 900,
                textAlign: 'center',
                lineHeight: 1.25,
                textShadow: '0 6px 0 #020617, 0 -4px 0 #020617, 4px 0 0 #020617, -4px 0 0 #020617',
              }}
            >
              この絵、1箇所だけ
              <br />
              <span style={{ color: '#fde047' }}>少しずつ変化！</span>
            </div>
          </div>
          <div
            style={{
              position: 'absolute',
              bottom: 240,
              left: 0,
              right: 0,
              textAlign: 'center',
              color: '#ffffff',
              fontSize: 74,
              fontWeight: 900,
              textShadow: '0 6px 0 #020617, 0 -4px 0 #020617, 4px 0 0 #020617, -4px 0 0 #020617',
            }}
          >
            何秒で気づける？
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

const AhaSceneOverlay: React.FC<{ scene: TimelineScene }> = ({ scene }) => {
  return (
    <>
      {scene.burst_text && (
        <div
          style={{
            position: 'absolute',
            top: 215,
            left: 36,
            right: 36,
            textAlign: 'center',
            color: '#ffffff',
            fontSize: 48,
            fontWeight: 900,
            textShadow:
              '0 4px 0 #000, 0 -4px 0 #000, 4px 0 0 #000, -4px 0 0 #000, 0 8px 22px rgba(0,0,0,0.95)',
          }}
        >
          {scene.burst_text}
        </div>
      )}

      {scene.visual_type === 'outro_cta' && (
        <div
          style={{
            position: 'absolute',
            bottom: 625,
            left: 56,
            right: 176,
            display: 'flex',
            justifyContent: 'center',
            zIndex: 32,
          }}
        >
          <div
            style={{
              backgroundColor: '#f59e0b',
              color: '#0f172a',
              fontSize: 30,
              fontWeight: 900,
              padding: '12px 28px',
              borderRadius: 999,
              border: '3px solid #ffffff',
              boxShadow: '0 8px 24px rgba(0,0,0,0.55)',
            }}
          >
            高評価・チャンネル登録で毎日脳トレ！
          </div>
        </div>
      )}

      <div
        style={{
          position: 'absolute',
          bottom: 455,
          left: 56,
          right: 176,
          pointerEvents: 'none',
          zIndex: 30,
        }}
      >
        <div
          style={{
            color: '#ffffff',
            fontSize: 38,
            fontWeight: 900,
            lineHeight: 1.45,
            textAlign: 'center',
            whiteSpace: 'pre-line',
            wordBreak: 'keep-all',
            overflowWrap: 'anywhere',
            WebkitTextStroke: '8px #020617',
            paintOrder: 'stroke fill',
            textShadow: '0 6px 20px rgba(0,0,0,0.95)',
          }}
        >
          {renderHighlightedTelop(scene.telop, scene.highlight)}
        </div>
      </div>
    </>
  );
};
