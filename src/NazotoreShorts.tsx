import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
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

export const NazotoreShorts: React.FC<Props> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Identify when the answer phase starts so answers are NEVER shown before countdown ends
  const answerScene = timeline.scenes.find((s) => s.stage === 'nz_answer');
  const countdownScene = timeline.scenes.find((s) => s.stage === 'nz_countdown');
  const answerStartFrame = answerScene ? answerScene.start_frame : timeline.meta.total_frames;

  const isAnswerPhase = frame >= answerStartFrame;
  const countdownActive =
    countdownScene &&
    frame >= countdownScene.start_frame &&
    frame < answerStartFrame;

  const remainingCountdownSec = countdownScene
    ? Math.max(1, Math.ceil((answerStartFrame - frame) / fps))
    : 0;

  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(180deg, #061026 0%, #0b1c3f 50%, #040a18 100%)',
        fontFamily: FONT_FAMILY,
        overflow: 'hidden',
      }}
    >
      {/* Subtle navy detective office backdrop */}
      <Img
        src={staticFile('images/mystery/bg_office.jpg')}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: 0.22,
          filter: 'saturate(0.75) hue-rotate(15deg)',
        }}
      />

      {/* Navy + Gold luxury detective frame */}
      <div
        style={{
          position: 'absolute',
          inset: 22,
          borderRadius: 28,
          border: '3px solid rgba(250, 204, 21, 0.52)',
          boxShadow: 'inset 0 0 60px rgba(2, 6, 23, 0.85)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 32,
          borderRadius: 22,
          border: '1px solid rgba(250, 204, 21, 0.24)',
          pointerEvents: 'none',
        }}
      />

      {/* Subtle mystery BGM */}
      <Audio src={staticFile('audio/bgm_mystery.mp3')} volume={0.07} loop />

      {/* Top gold detective badge */}
      <div
        style={{
          position: 'absolute',
          top: 96,
          left: 48,
          right: 48,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          zIndex: 25,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 24px',
            borderRadius: 999,
            backgroundColor: 'rgba(10, 22, 52, 0.92)',
            border: '2px solid #facc15',
            color: '#facc15',
            fontSize: 28,
            fontWeight: 900,
            letterSpacing: 1.5,
          }}
        >
          <span>🔎</span>
          <span>{timeline.meta.series_header || 'ミステリー探偵局 ナゾトレ'}</span>
        </div>

        {countdownActive && (
          <div
            style={{
              padding: '10px 26px',
              borderRadius: 999,
              backgroundColor: 'rgba(220, 38, 38, 0.92)',
              border: '2px solid #fde047',
              color: '#ffffff',
              fontSize: 34,
              fontWeight: 900,
            }}
          >
            あと {remainingCountdownSec} 秒
          </div>
        )}

        {isAnswerPhase && (
          <div
            style={{
              padding: '10px 26px',
              borderRadius: 999,
              backgroundColor: 'rgba(234, 179, 8, 0.95)',
              border: '2px solid #ffffff',
              color: '#061026',
              fontSize: 30,
              fontWeight: 900,
            }}
          >
            正解発表！
          </div>
        )}
      </div>

      {/* Render active scene */}
      {timeline.scenes.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.start_frame}
          durationInFrames={scene.duration_frames}
        >
          {scene.audio_file && <Audio src={staticFile(scene.audio_file)} volume={1.0} />}
          <NazotoreSceneBody scene={scene} fps={fps} />
        </Sequence>
      ))}

      {/* 冒頭0.1秒（3フレーム）専用サムネイルカバー（スマホのYouTubeアプリで左端を選択可能） */}
      {frame < 3 && timeline.scenes[0] && (
        <AbsoluteFill
          style={{
            background: 'linear-gradient(180deg, #061026 0%, #0b1c3f 55%, #040a18 100%)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '0 64px',
            zIndex: 60,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 24,
              borderRadius: 28,
              border: '4px solid #facc15',
            }}
          />
          <div
            style={{
              padding: '14px 36px',
              borderRadius: 999,
              backgroundColor: '#dc2626',
              border: '3px solid #fde047',
              color: '#ffffff',
              fontSize: 40,
              fontWeight: 900,
              marginBottom: 42,
            }}
          >
            🔎 ミステリー探偵局 ナゾトレ
          </div>
          <div
            style={{
              color: '#ffffff',
              fontSize: 82,
              fontWeight: 900,
              textAlign: 'center',
              lineHeight: 1.28,
              textShadow: '0 6px 24px rgba(0,0,0,0.95)',
              marginBottom: 34,
            }}
          >
            {timeline.scenes[0].burst_text || 'この謎、解けますか？'}
          </div>
          <div
            style={{
              color: '#fde047',
              fontSize: 48,
              fontWeight: 900,
              textAlign: 'center',
              lineHeight: 1.35,
            }}
          >
            {timeline.scenes[0].sub_text || '答えは動画の最後！'}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};


const SEVEN_SEG_MAP: Record<string, string[]> = {
  '0': ['a', 'b', 'c', 'd', 'e', 'f'],
  '1': ['b', 'c'],
  '2': ['a', 'b', 'g', 'e', 'd'],
  '3': ['a', 'b', 'g', 'c', 'd'],
  '4': ['f', 'g', 'b', 'c'],
  '5': ['a', 'f', 'g', 'c', 'd'],
  '6': ['a', 'f', 'g', 'e', 'c', 'd'],
  '7': ['a', 'b', 'c'],
  '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  '9': ['a', 'b', 'c', 'd', 'f', 'g'],
};

const SEG_LINES: Record<string, [number, number, number, number]> = {
  a: [18, 12, 62, 12],
  b: [68, 18, 68, 62],
  c: [68, 74, 68, 118],
  d: [18, 124, 62, 124],
  e: [12, 74, 12, 118],
  f: [12, 18, 12, 62],
  g: [18, 68, 62, 68],
};

const DotSegment: React.FC<{
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  ghost?: boolean;
}> = ({ x1, y1, x2, y2, color, ghost = false }) => {
  const dots = 4;
  return (
    <g opacity={ghost ? 0.22 : 1}>
      {Array.from({ length: dots }).map((_, idx) => {
        const t = dots === 1 ? 0.5 : idx / (dots - 1);
        const cx = x1 + (x2 - x1) * t;
        const cy = y1 + (y2 - y1) * t;
        return (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={ghost ? 5 : 6.8}
            fill={color}
          />
        );
      })}
    </g>
  );
};

const MatchstickEquationCard: React.FC<{
  equation: string;
  isAnswer?: boolean;
}> = ({ equation, isAnswer = false }) => {
  const normalized = equation
    .replace(/＋/g, '+')
    .replace(/[−ー-]/g, '-')
    .replace(/＝/g, '=')
    .replace(/\s+/g, '');
  const chars = normalized.split('');

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 22,
        padding: '28px 40px',
        borderRadius: 28,
        backgroundColor: 'rgba(6, 14, 36, 0.92)',
        border: isAnswer ? '4px solid #4ade80' : '4px solid #facc15',
        boxShadow: '0 14px 36px rgba(0,0,0,0.75)',
        margin: '0 auto',
      }}
    >
      {chars.map((ch, idx) => {
        if (ch === '+' || ch === '-' || ch === '=') {
          return (
            <svg key={idx} width={64} height={136} viewBox="0 0 64 136">
              {ch === '+' && (
                <>
                  <DotSegment x1={10} y1={68} x2={54} y2={68} color="#fde047" />
                  <DotSegment x1={32} y1={42} x2={32} y2={94} color="#fde047" />
                </>
              )}
              {ch === '-' && (
                <>
                  <DotSegment x1={10} y1={68} x2={54} y2={68} color="#fde047" />
                  {isAnswer && (
                    <DotSegment x1={32} y1={42} x2={32} y2={94} color="#94a3b8" ghost />
                  )}
                </>
              )}
              {ch === '=' && (
                <>
                  <DotSegment x1={10} y1={52} x2={54} y2={52} color="#38bdf8" />
                  <DotSegment x1={10} y1={84} x2={54} y2={84} color="#38bdf8" />
                </>
              )}
            </svg>
          );
        }
        const segs = SEVEN_SEG_MAP[ch] || [];
        return (
          <svg key={idx} width={80} height={136} viewBox="0 0 80 136">
            {Object.entries(SEG_LINES).map(([segKey, [x1, y1, x2, y2]]) => {
              const active = segs.includes(segKey);
              if (!active) {
                return (
                  <DotSegment key={segKey} x1={x1} y1={y1} x2={x2} y2={y2} color="#334155" ghost />
                );
              }
              const isMovedSeg = isAnswer && idx === 0 && ch === '8' && segKey === 'b';
              return (
                <DotSegment
                  key={segKey}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  color={isMovedSeg ? '#4ade80' : '#ffffff'}
                />
              );
            })}
          </svg>
        );
      })}
    </div>
  );
};

const extractMatchstickEq = (txt?: string): string | null => {
  if (!txt) return null;
  const m = txt.match(/[0-9]\s*[＋+−ー\-]\s*[0-9]\s*[＝=]\s*[0-9]/);
  return m ? m[0] : null;
};

const NazotoreSceneBody: React.FC<{ scene: TimelineScene; fps: number }> = ({ scene, fps }) => {
  const localFrame = useCurrentFrame();
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 16, stiffness: 130 },
  });
  const scale = interpolate(pop, [0, 1], [0.94, 1]);
  const isAnswer = scene.stage === 'nz_answer';

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {/* Main huge white question / answer headline */}
      {scene.burst_text && (
        <div
          style={{
            position: 'absolute',
            top: 230,
            left: 52,
            right: 52,
            textAlign: 'center',
            transform: `scale(${scale})`,
          }}
        >
          {(() => {
            const eq = extractMatchstickEq(scene.burst_text);
            if (eq) {
              return (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
                  {isAnswer && (
                    <div
                      style={{
                        color: '#4ade80',
                        fontSize: 48,
                        fontWeight: 900,
                        textShadow: '0 4px 12px rgba(0,0,0,0.95)',
                      }}
                    >
                      正解！
                    </div>
                  )}
                  <MatchstickEquationCard equation={eq} isAnswer={isAnswer} />
                </div>
              );
            }
            return (
              <div
                style={{
                  color: isAnswer ? '#fde047' : '#ffffff',
                  fontSize: scene.burst_text.length > 16 ? 56 : 68,
                  fontWeight: 900,
                  lineHeight: 1.3,
                  textShadow:
                    '0 5px 0 #020617, 0 -4px 0 #020617, 4px 0 0 #020617, -4px 0 0 #020617, 0 12px 30px rgba(0,0,0,0.95)',
                }}
              >
                {scene.burst_text}
              </div>
            );
          })()}
          {scene.sub_text && (
            <div
              style={{
                marginTop: 22,
                color: '#fcd34d',
                fontSize: 38,
                fontWeight: 800,
                lineHeight: 1.35,
                textShadow: '0 4px 16px rgba(0,0,0,0.95)',
              }}
            >
              {scene.sub_text}
            </div>
          )}
        </div>
      )}

      {/* Gold-bordered choice cards (① ② ③) or answer highlight */}
      {scene.points && scene.points.length > 0 && (
        <div
          style={{
            position: 'absolute',
            top: 630,
            left: 64,
            right: 64,
            display: 'flex',
            flexDirection: 'column',
            gap: 24,
          }}
        >
          {scene.points.map((pt, i) => {
            const ptEq = !isAnswer && i === 0 ? extractMatchstickEq(pt) : null;
            if (ptEq && pt.trim() === ptEq.trim()) {
              return (
                <div key={i} style={{ display: 'flex', justifyContent: 'center', marginBottom: 6 }}>
                  <MatchstickEquationCard equation={ptEq} isAnswer={false} />
                </div>
              );
            }
            return (
              <div
                key={i}
                style={{
                  padding: '26px 34px',
                  borderRadius: 22,
                  backgroundColor: isAnswer && i === 0
                    ? 'rgba(234, 179, 8, 0.22)'
                    : 'rgba(10, 22, 52, 0.88)',
                  border: isAnswer && i === 0
                    ? '3px solid #facc15'
                    : '2px solid rgba(250, 204, 21, 0.58)',
                  boxShadow: '0 10px 26px rgba(0,0,0,0.55)',
                  color: '#ffffff',
                  fontSize: 44,
                  fontWeight: 900,
                  lineHeight: 1.35,
                }}
              >
                {pt}
              </div>
            );
          })}
        </div>
      )}

      {/* Lower narration subtitle (above Shorts UI) */}
      <div
        style={{
          position: 'absolute',
          bottom: 455,
          left: 56,
          right: 176,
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
    </AbsoluteFill>
  );
};
