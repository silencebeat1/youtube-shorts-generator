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

const STARS = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 197 + 53) % 100),
  y: ((i * 313 + 29) % 100),
  r: (i % 3) * 0.9 + 0.8,
  speed: (i % 5) * 0.04 + 0.03,
  phase: i * 0.9,
}));

const StarfieldLayer: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
    <svg width="1080" height="1920" viewBox="0 0 1080 1920">
      {STARS.map((s, idx) => {
        const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(frame * s.speed + s.phase));
        return (
          <circle
            key={idx}
            cx={(s.x / 100) * 1080}
            cy={(s.y / 100) * 1920}
            r={s.r}
            fill="#e2e8f0"
            opacity={twinkle}
          />
        );
      })}
    </svg>
  </AbsoluteFill>
);

const StageVisualOverlay: React.FC<{
  scene: TimelineScene;
  localFrame: number;
  fps: number;
  globalFrame: number;
  totalFrames: number;
  isLastScene: boolean;
}> = ({ scene, localFrame, fps, globalFrame, totalFrames, isLastScene }) => {
  const stage = scene.stage || '';
  const dur = Math.max(1, scene.duration_frames);
  const progress = Math.min(1, Math.max(0, localFrame / dur));
  const enter = spring({
    frame: localFrame,
    fps,
    config: { damping: 18, stiffness: 110 },
  });

  if (stage === 'ns_distant_pulse') {
    const pulse = 0.65 + 0.35 * Math.sin(localFrame * 0.35);
    const ringScale = 1 + ((localFrame % 36) / 36) * 2.2;
    const ringOpacity = interpolate(localFrame % 36, [0, 36], [0.7, 0]);
    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', pointerEvents: 'none' }}>
        <svg width="560" height="560" viewBox="0 0 560 560">
          <defs>
            <radialGradient id="nsDotGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
              <stop offset="25%" stopColor="#67e8f9" stopOpacity="0.9" />
              <stop offset="65%" stopColor="#0284c7" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle
            cx="280"
            cy="280"
            r={38 * ringScale}
            fill="none"
            stroke="#67e8f9"
            strokeWidth="2.5"
            opacity={ringOpacity}
          />
          <circle cx="280" cy="280" r={54 * pulse} fill="url(#nsDotGlow)" />
          <circle cx="280" cy="280" r={7 + 2 * pulse} fill="#ffffff" />
        </svg>
      </AbsoluteFill>
    );
  }

  if (stage === 'ns_pulsar_spin') {
    const angle = (localFrame * 24) % 360;
    const revCount = Math.min(716, Math.round(interpolate(localFrame, [0, 45], [120, 716], { extrapolateRight: 'clamp' })));
    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', pointerEvents: 'none', opacity: enter }}>
        <svg width="780" height="780" viewBox="0 0 780 780">
          <defs>
            <linearGradient id="beamTop" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="beamBottom" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="pulsarCore" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#67e8f9" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g transform={`translate(390 390) rotate(${angle})`}>
            <polygon points="-14,0 14,0 64,-340 -64,-340" fill="url(#beamTop)" opacity="0.72" />
            <polygon points="-14,0 14,0 64,340 -64,340" fill="url(#beamBottom)" opacity="0.72" />
            <ellipse cx="0" cy="0" rx="135" ry="38" fill="none" stroke="rgba(125,211,252,0.45)" strokeWidth="2" strokeDasharray="6 6" />
          </g>
          <circle cx="390" cy="390" r="56" fill="url(#pulsarCore)" />
          <circle cx="390" cy="390" r="18" fill="#ffffff" />
        </svg>
        <div
          style={{
            position: 'absolute',
            top: '62%',
            color: '#67e8f9',
            fontSize: 34,
            fontWeight: 900,
            letterSpacing: 2,
            fontFamily: FONT_FAMILY,
            textShadow: '0 4px 18px rgba(0,0,0,0.95)',
          }}
        >
          毎秒 {revCount} 回転
        </div>
      </AbsoluteFill>
    );
  }

  if (stage === 'ns_density_scale') {
    const tilt = interpolate(localFrame, [0, 35], [0, 14], { extrapolateRight: 'clamp' });
    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', pointerEvents: 'none', opacity: enter }}>
        <svg width="860" height="520" viewBox="0 0 860 520">
          {/* Fulcrum */}
          <polygon points="430,360 395,430 465,430" fill="rgba(148,163,184,0.8)" />
          <g transform={`translate(430 355) rotate(${tilt})`}>
            <line x1="-260" y1="0" x2="260" y2="0" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" />
            {/* Left: 1cm sugar cube */}
            <rect x="-250" y="-66" width="56" height="56" rx="8" fill="#67e8f9" stroke="#ffffff" strokeWidth="3" />
            <text x="-222" y="-88" textAnchor="middle" fill="#e0f2fe" fontSize="26" fontWeight="900">
              1cm³（角砂糖）
            </text>
            {/* Right: 1 billion tons */}
            <circle cx="222" cy="-42" r="46" fill="rgba(251,191,36,0.22)" stroke="#fbbf24" strokeWidth="3" />
            <text x="222" y="-34" textAnchor="middle" fill="#fde047" fontSize="24" fontWeight="900">
              10億トン
            </text>
            <text x="222" y="-104" textAnchor="middle" fill="#fef08a" fontSize="24" fontWeight="800">
              人類80億人分以上
            </text>
          </g>
        </svg>
      </AbsoluteFill>
    );
  }

  if (stage === 'ns_gravity_lens') {
    const dashOffset = -(localFrame * 3.5);
    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', pointerEvents: 'none', opacity: enter }}>
        <svg width="820" height="560" viewBox="0 0 820 560">
          <defs>
            <radialGradient id="lensStar" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0369a1" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Bent light rays coming from behind the star */}
          <path
            d="M 110 210 Q 410 40 710 210"
            fill="none"
            stroke="#fde047"
            strokeWidth="4"
            strokeDasharray="16 10"
            strokeDashoffset={dashOffset}
            opacity="0.9"
          />
          <path
            d="M 110 350 Q 410 520 710 350"
            fill="none"
            stroke="#fde047"
            strokeWidth="4"
            strokeDasharray="16 10"
            strokeDashoffset={dashOffset}
            opacity="0.9"
          />
          <path
            d="M 150 250 Q 410 120 670 250"
            fill="none"
            stroke="#67e8f9"
            strokeWidth="3"
            strokeDasharray="12 10"
            strokeDashoffset={dashOffset}
            opacity="0.8"
          />
          <path
            d="M 150 310 Q 410 440 670 310"
            fill="none"
            stroke="#67e8f9"
            strokeWidth="3"
            strokeDasharray="12 10"
            strokeDashoffset={dashOffset}
            opacity="0.8"
          />
          <circle cx="410" cy="280" r="88" fill="url(#lensStar)" />
          <circle cx="410" cy="280" r="46" fill="#e0f2fe" />
          <text x="145" y="185" fill="#fef08a" fontSize="24" fontWeight="900">
            裏側の光
          </text>
          <text x="650" y="185" fill="#fef08a" fontSize="24" fontWeight="900">
            曲げて届く
          </text>
        </svg>
      </AbsoluteFill>
    );
  }

  if (stage === 'ns_atom_stretch') {
    const stretch = interpolate(localFrame, [0, 50], [1, 4.4], { extrapolateRight: 'clamp' });
    const squeeze = interpolate(localFrame, [0, 50], [1, 0.22], { extrapolateRight: 'clamp' });
    return (
      <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', pointerEvents: 'none', opacity: enter }}>
        <svg width="720" height="620" viewBox="0 0 720 620">
          {/* Magnetic field lines */}
          {[-180, -100, 100, 180].map((offset, i) => (
            <line
              key={i}
              x1={360 + offset}
              y1="60"
              x2={360 + offset}
              y2="560"
              stroke="rgba(56,189,248,0.4)"
              strokeWidth="2"
              strokeDasharray="10 8"
            />
          ))}
          <g transform={`translate(360 310) scale(${squeeze} ${stretch})`}>
            <circle cx="0" cy="0" r="68" fill="rgba(103,232,249,0.22)" stroke="#67e8f9" strokeWidth="4" />
            <circle cx="0" cy="0" r="14" fill="#fde047" />
          </g>
          <text x="360" y="575" textAnchor="middle" fill="#67e8f9" fontSize="28" fontWeight="900">
            100兆ガウスの超強磁場 → 縦200倍に引き伸ばされる
          </text>
        </svg>
      </AbsoluteFill>
    );
  }

  if (stage === 'ns_descent_countdown') {
    const remainingSec = Math.max(0, 20 * (1 - progress)).toFixed(1);
    return (
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        <div
          style={{
            position: 'absolute',
            top: 120,
            right: 40,
            padding: '12px 22px',
            borderRadius: 16,
            backgroundColor: 'rgba(6, 12, 28, 0.78)',
            border: '1.5px solid rgba(56, 189, 248, 0.55)',
            textAlign: 'right',
            fontFamily: FONT_FAMILY,
          }}
        >
          <div style={{ color: '#94a3b8', fontSize: 18, fontWeight: 700 }}>
            表面到達まで
          </div>
          <div style={{ color: '#38bdf8', fontSize: 42, fontWeight: 900, lineHeight: 1.1 }}>
            {remainingSec} 秒
          </div>
          <div style={{ color: '#fde047', fontSize: 18, fontWeight: 800, marginTop: 4 }}>
            落下速度：光速の約50%
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (stage === 'ns_surface_ocean') {
    const loopFade = isLastScene
      ? interpolate(progress, [0.76, 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 0;
    const pulse = 0.65 + 0.35 * Math.sin(globalFrame * 0.35);
    return (
      <AbsoluteFill style={{ pointerEvents: 'none' }}>
        {loopFade > 0 && (
          <AbsoluteFill
            style={{
              backgroundColor: '#02040a',
              opacity: loopFade,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <svg width="560" height="560" viewBox="0 0 560 560">
              <circle cx="280" cy="280" r={46 * pulse} fill="rgba(103,232,249,0.28)" />
              <circle cx="280" cy="280" r={7 + 2 * pulse} fill="#ffffff" />
            </svg>
          </AbsoluteFill>
        )}
      </AbsoluteFill>
    );
  }

  // Fallback for totalFrames check
  void totalFrames;
  return null;
};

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

export const ImmersiveSpaceShorts: React.FC<Props> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const totalFrames = Math.max(1, timeline.meta.total_frames);
  const bgmFile = (timeline as TimelineData & { bgm_file?: string }).bgm_file || 'audio/bgm_space.mp3';

  return (
    <AbsoluteFill style={{ backgroundColor: '#02040a', fontFamily: FONT_FAMILY, overflow: 'hidden' }}>
      {/* Subtle ambient background music */}
      <Audio src={staticFile(bgmFile)} volume={0.06} loop />

      {timeline.scenes.map((scene, idx) => {
        const isLastScene = idx === timeline.scenes.length - 1;
        return (
          <Sequence
            key={scene.id}
            from={scene.start_frame}
            durationInFrames={scene.duration_frames}
          >
            <ImmersiveSceneLayer
              scene={scene}
              fps={fps}
              globalFrame={frame}
              totalFrames={totalFrames}
              isLastScene={isLastScene}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

const ImmersiveSceneLayer: React.FC<{
  scene: TimelineScene;
  fps: number;
  globalFrame: number;
  totalFrames: number;
  isLastScene: boolean;
}> = ({ scene, fps, globalFrame, totalFrames, isLastScene }) => {
  const localFrame = useCurrentFrame();
  const dur = Math.max(1, scene.duration_frames);
  const zoomScale =
    scene.stage === 'ns_descent_countdown'
      ? interpolate(localFrame, [0, dur], [1.0, 1.24], { extrapolateRight: 'clamp' })
      : interpolate(localFrame, [0, dur], [1.02, 1.1], { extrapolateRight: 'clamp' });

  const panX = scene.stage === 'ns_surface_ocean'
    ? interpolate(localFrame, [0, dur], [-12, 12], { extrapolateRight: 'clamp' })
    : 0;

  const badgeLabel = scene.top_label || scene.badge || '解説';
  const isRealPhoto = badgeLabel.includes('実写') || badgeLabel.includes('本物');

  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {/* Scene narration audio */}
      {scene.audio_file && <Audio src={staticFile(scene.audio_file)} volume={1.0} />}

      {/* Fullscreen vertical visual */}
      {scene.image && (
        <Img
          src={staticFile(scene.image)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${zoomScale}) translateX(${panX}px)`,
          }}
        />
      )}

      {/* Subtle starfield + top/bottom dark vignette for readability */}
      <StarfieldLayer frame={globalFrame} />
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(180deg, rgba(2,4,10,0.68) 0%, rgba(2,4,10,0.08) 26%, rgba(2,4,10,0.08) 60%, rgba(2,4,10,0.86) 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* Stage-specific real-time SVG physics animation */}
      <StageVisualOverlay
        scene={scene}
        localFrame={localFrame}
        fps={fps}
        globalFrame={globalFrame}
        totalFrames={totalFrames}
        isLastScene={isLastScene}
      />

      {/* Top-left compact [実写] / [計算] badge + source credit */}
      <div
        style={{
          position: 'absolute',
          top: 120,
          left: 32,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 16px',
          borderRadius: 999,
          backgroundColor: 'rgba(4, 9, 20, 0.74)',
          border: isRealPhoto
            ? '1.5px solid rgba(52, 211, 153, 0.7)'
            : '1.5px solid rgba(56, 189, 248, 0.55)',
        }}
      >
        <span
          style={{
            color: isRealPhoto ? '#6ee7b7' : '#7dd3fc',
            fontSize: 22,
            fontWeight: 900,
          }}
        >
          [{badgeLabel}]
        </span>
        {scene.source_tag && (
          <span
            style={{
              color: 'rgba(226, 232, 240, 0.9)',
              fontSize: 20,
              fontWeight: 600,
            }}
          >
            {scene.source_tag}
          </span>
        )}
      </div>

      {/* Single crisp center keyword without heavy box */}
      {scene.burst_text && (
        <div
          style={{
            position: 'absolute',
            top: 265,
            left: 48,
            right: 48,
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              color: '#ffffff',
              fontSize: scene.burst_text.length > 10 ? 58 : 70,
              fontWeight: 900,
              lineHeight: 1.18,
              letterSpacing: 2,
              textShadow:
                '0 4px 24px rgba(0,0,0,0.98), 0 0 28px rgba(56,189,248,0.45)',
            }}
          >
            {scene.burst_text}
          </div>
          {scene.sub_text && (
            <div
              style={{
                marginTop: 10,
                color: '#bae6fd',
                fontSize: 28,
                fontWeight: 800,
                textShadow: '0 3px 14px rgba(0,0,0,0.98)',
              }}
            >
              {scene.sub_text}
            </div>
          )}
        </div>
      )}

      {/* Clean thin lower subtitle (above Shorts bottom UI) */}
      <div
        style={{
          position: 'absolute',
          bottom: 455,
          left: 56,
          right: 176,
          pointerEvents: 'none',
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
