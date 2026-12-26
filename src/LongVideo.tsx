import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  Loop,
  OffthreadVideo,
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

const THUMB_FRAME_COUNT = 2; // 0〜1フレーム目（0.06秒）をYouTube横動画カスタムサムネイル専用にする

const LONG_STARS = Array.from({ length: 48 }, (_, i) => ({
  x: (i * 211 + 37) % 100,
  y: (i * 331 + 19) % 100,
  r: (i % 3) * 0.9 + 0.9,
  speed: (i % 5) * 0.03 + 0.025,
  phase: i * 0.8,
  driftX: ((i % 7) - 3) * 0.14,
}));

const SpaceStarfieldOverlay: React.FC<{ frame: number }> = ({ frame }) => (
  <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
    <svg width="1920" height="1080" viewBox="0 0 1920 1080">
      {LONG_STARS.map((s, idx) => {
        const twinkle = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(frame * s.speed + s.phase));
        const cx = (((s.x / 100) * 1920 + frame * s.driftX) % 1920 + 1920) % 1920;
        const cy = (s.y / 100) * 1080;
        return (
          <circle key={idx} cx={cx} cy={cy} r={s.r} fill="#e2e8f0" opacity={twinkle} />
        );
      })}
    </svg>
  </AbsoluteFill>
);

const SpaceSimulationOverlay: React.FC<{
  sceneId: string;
  frame: number;
  durationFrames: number;
}> = ({ sceneId, frame, durationFrames }) => {
  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationFrames)));

  // 1. Voyager Swingby / Interstellar Trajectory Simulation (full loop around Jupiter -> Saturn -> interstellar)
  if (sceneId === 'sp10_01_intro' || sceneId === 'sp10_02_grand_tour') {
    const tRaw = (frame % 210) / 210;
    const J: [number, number] = [136, 108];
    const rJ = 24;
    const S: [number, number] = [232, 76];
    const rS = 22;

    let vx = 66;
    let vy = 134;
    let phaseLabel = '地球出発';
    let jupGlow = 0.25;
    let satGlow = 0.25;

    if (tRaw < 0.18) {
      const u = tRaw / 0.18;
      vx = 66 + (J[0] - rJ - 66) * u;
      vy = 134 + (J[1] - 134) * u;
      phaseLabel = '木星へ接近中';
    } else if (tRaw < 0.44) {
      const u = (tRaw - 0.18) / 0.26;
      const theta = Math.PI - u * Math.PI * 2;
      vx = J[0] + rJ * Math.cos(theta);
      vy = J[1] + rJ * Math.sin(theta);
      phaseLabel = '⚡ 木星を周回・スイングバイ加速！';
      jupGlow = 0.95;
    } else if (tRaw < 0.6) {
      const u = (tRaw - 0.44) / 0.16;
      vx = (J[0] - rJ) + ((S[0] - rS) - (J[0] - rJ)) * u;
      vy = J[1] + (S[1] - J[1]) * u;
      phaseLabel = '土星へ向けて加速中';
      jupGlow = 0.4;
      satGlow = 0.6;
    } else if (tRaw < 0.84) {
      const u = (tRaw - 0.6) / 0.24;
      const theta = Math.PI - u * Math.PI * 2;
      vx = S[0] + rS * Math.cos(theta);
      vy = S[1] + rS * Math.sin(theta);
      phaseLabel = '⚡ 土星を周回・さらに加速！';
      satGlow = 0.95;
    } else {
      const u = (tRaw - 0.84) / 0.16;
      vx = (S[0] + rS) + (358 - (S[0] + rS)) * u;
      vy = S[1] + (24 - S[1]) * u;
      phaseLabel = '🚀 太陽系外へ脱出！';
      satGlow = 0.4;
    }

    return (
      <div
        style={{
          position: 'absolute',
          right: 54,
          bottom: 240,
          width: 420,
          padding: '16px 20px',
          borderRadius: 20,
          backgroundColor: 'rgba(6, 13, 26, 0.78)',
          border: '1.5px solid rgba(56, 189, 248, 0.55)',
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ color: '#7dd3fc', fontSize: 17, fontWeight: 900 }}>
            🛰️ スイングバイ軌道
          </span>
          <span style={{ color: '#fde047', fontSize: 15, fontWeight: 900 }}>
            {phaseLabel}
          </span>
        </div>
        <svg width="380" height="175" viewBox="0 0 380 175">
          {/* Orbits centered on Sun (42, 118) */}
          <circle cx="42" cy="118" r="32" fill="none" stroke="rgba(148,163,184,0.28)" strokeDasharray="4 4" />
          <circle cx="42" cy="118" r="98" fill="none" stroke="rgba(249,115,22,0.3)" strokeDasharray="4 4" />
          <circle cx="42" cy="118" r="196" fill="none" stroke="rgba(234,179,8,0.28)" strokeDasharray="4 4" />
          {/* Sun */}
          <circle cx="42" cy="118" r="11" fill="#fbbf24" />
          <text x="42" y="142" textAnchor="middle" fill="#fde68a" fontSize="11" fontWeight="800">太陽</text>
          {/* Trajectory path: approach -> Jupiter loop -> transfer -> Saturn loop -> escape */}
          <line x1="66" y1="134" x2={J[0] - rJ} y2={J[1]} stroke="#22d3ee" strokeWidth="2.2" strokeDasharray="5 4" />
          <circle cx={J[0]} cy={J[1]} r={rJ} fill="none" stroke="#22d3ee" strokeWidth="2.4" strokeDasharray="5 4" opacity={0.85} />
          <line x1={J[0] - rJ} y1={J[1]} x2={S[0] - rS} y2={S[1]} stroke="#22d3ee" strokeWidth="2.2" strokeDasharray="5 4" />
          <circle cx={S[0]} cy={S[1]} r={rS} fill="none" stroke="#22d3ee" strokeWidth="2.4" strokeDasharray="5 4" opacity={0.85} />
          <line x1={S[0] + rS} y1={S[1]} x2="358" y2="24" stroke="#22d3ee" strokeWidth="2.5" strokeDasharray="5 4" />
          {/* Jupiter + gravity ring */}
          <circle cx={J[0]} cy={J[1]} r={rJ + 4} fill="none" stroke="#f97316" strokeWidth="1.5" opacity={jupGlow} />
          <circle cx={J[0]} cy={J[1]} r="11" fill="#f97316" />
          <text x={J[0]} y={J[1] - 28} textAnchor="middle" fill="#fdba74" fontSize="12" fontWeight="900">木星</text>
          {/* Saturn + ring + gravity ring */}
          <circle cx={S[0]} cy={S[1]} r={rS + 4} fill="none" stroke="#eab308" strokeWidth="1.5" opacity={satGlow} />
          <ellipse cx={S[0]} cy={S[1]} rx="16" ry="5" fill="none" stroke="#fde047" strokeWidth="2" transform={`rotate(-18 ${S[0]} ${S[1]})`} />
          <circle cx={S[0]} cy={S[1]} r="8" fill="#eab308" />
          <text x={S[0]} y={S[1] - 26} textAnchor="middle" fill="#fde047" fontSize="12" fontWeight="900">土星</text>
          {/* Animated Voyager probe */}
          <circle cx={vx} cy={vy} r="6.5" fill="#38bdf8" />
          <circle cx={vx} cy={vy} r="12" fill="none" stroke="#67e8f9" strokeWidth="1.8" opacity="0.85" />
          <text x={vx} y={vy - 15} textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900">
            Voyager 1
          </text>
        </svg>
      </div>
    );
  }

  // 2. Pale Blue Dot target ring
  if (sceneId === 'sp10_07_pale_blue_dot') {
    const pulse = 1 + 0.16 * Math.sin(frame * 0.15);
    return (
      <div
        style={{
          position: 'absolute',
          right: 54,
          bottom: 240,
          padding: '14px 22px',
          borderRadius: 18,
          backgroundColor: 'rgba(6, 13, 26, 0.72)',
          border: '1.5px solid rgba(56, 189, 248, 0.6)',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          pointerEvents: 'none',
        }}
      >
        <svg width="56" height="56" viewBox="0 0 56 56">
          <circle cx="28" cy="28" r={18 * pulse} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
          <circle cx="28" cy="28" r="4" fill="#60a5fa" />
        </svg>
        <div>
          <div style={{ color: '#7dd3fc', fontSize: 18, fontWeight: 900 }}>地球のサイズ：わずか 0.12 ピクセル</div>
          <div style={{ color: '#e2e8f0', fontSize: 16, fontWeight: 700 }}>60億km彼方からの実写記録</div>
        </div>
      </div>
    );
  }

  // 3. Heliopause Particle Collision Simulation
  if (sceneId === 'sp10_09_heliopause') {
    return (
      <div
        style={{
          position: 'absolute',
          right: 54,
          bottom: 240,
          width: 410,
          padding: '16px 20px',
          borderRadius: 20,
          backgroundColor: 'rgba(6, 13, 26, 0.74)',
          border: '1.5px solid rgba(251, 191, 36, 0.55)',
          pointerEvents: 'none',
        }}
      >
        <div style={{ color: '#fde047', fontSize: 18, fontWeight: 900, marginBottom: 6 }}>
          ⚡ 太陽風 vs 星間宇宙線 シミュレーション
        </div>
        <svg width="370" height="140" viewBox="0 0 370 140">
          {/* Boundary curve */}
          <path d="M 210 10 Q 250 70 210 130" fill="none" stroke="#38bdf8" strokeWidth="3" />
          <text x="225" y="25" fill="#7dd3fc" fontSize="12" fontWeight="900">ヘリオポーズ</text>
          {/* Solar wind particles moving right */}
          {[0, 1, 2, 3, 4].map((i) => {
            const p = ((frame * 2.5 + i * 38) % 190);
            return <circle key={i} cx={20 + p} cy={25 + i * 22} r="3.5" fill="#fbbf24" opacity="0.9" />;
          })}
          {/* Cosmic rays deflecting outside */}
          {[0, 1, 2, 3].map((i) => {
            const p = ((frame * 2.2 + i * 44) % 120);
            return <circle key={i} cx={360 - p} cy={30 + i * 25} r="3.5" fill="#67e8f9" opacity="0.9" />;
          })}
        </svg>
      </div>
    );
  }

  // 4. RTG Power Decay Gauge
  if (sceneId === 'sp10_11_miracle_recovery') {
    const watt = Math.round(interpolate(progress, [0, 1], [470, 220]));
    return (
      <div
        style={{
          position: 'absolute',
          right: 54,
          bottom: 240,
          width: 390,
          padding: '16px 22px',
          borderRadius: 20,
          backgroundColor: 'rgba(6, 13, 26, 0.76)',
          border: '1.5px solid rgba(248, 113, 113, 0.6)',
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#fca5a5', fontSize: 18, fontWeight: 900 }}>
          <span>🔋 原子力電池（RTG）出力推移</span>
          <span>{watt} W</span>
        </div>
        <div style={{ marginTop: 10, height: 14, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden' }}>
          <div
            style={{
              width: `${(watt / 470) * 100}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #ef4444, #fbbf24)',
            }}
          />
        </div>
        <div style={{ marginTop: 6, color: '#cbd5e1', fontSize: 14, fontWeight: 700 }}>
          1977年(470W) → 現在(約220W) → 2030年代(途絶)
        </div>
      </div>
    );
  }

  // 5. Continental Drift 4Ba Reverse Timeline (for sp11_*)
  if (sceneId.startsWith('sp11_')) {
    const eras = [
      { id: 'sp11_01', label: '現在' },
      { id: 'sp11_03', label: '5000万年前' },
      { id: 'sp11_04', label: '6600万年前' },
      { id: 'sp11_05', label: '2.5億年前' },
      { id: 'sp11_07', label: '7億年前' },
      { id: 'sp11_09', label: '40億年前' },
    ];
    return (
      <div
        style={{
          position: 'absolute',
          right: 54,
          bottom: 240,
          padding: '12px 20px',
          borderRadius: 18,
          backgroundColor: 'rgba(6, 13, 26, 0.72)',
          border: '1.5px solid rgba(56, 189, 248, 0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          pointerEvents: 'none',
        }}
      >
        <span style={{ color: '#7dd3fc', fontSize: 16, fontWeight: 900 }}>⏪ 地球史</span>
        {eras.map((e, idx) => {
          const active = sceneId.startsWith(e.id);
          return (
            <span
              key={idx}
              style={{
                padding: '4px 10px',
                borderRadius: 999,
                fontSize: 15,
                fontWeight: 900,
                backgroundColor: active ? '#38bdf8' : 'rgba(255,255,255,0.08)',
                color: active ? '#040a18' : '#94a3b8',
              }}
            >
              {e.label}
            </span>
          );
        })}
      </div>
    );
  }

  return null;
};

const ImpactThumbToken: React.FC<{
  text: string;
  variant: 'white' | 'red' | 'yellow';
  outerStroke: number;
  innerStroke: number;
}> = ({ text, variant, outerStroke, innerStroke }) => {
  const fillColor =
    variant === 'red' ? '#ff1e2d' : variant === 'yellow' ? '#ffe600' : '#ffffff';
  const hasWhiteInner = variant === 'red';
  return (
    <span style={{ position: 'relative', display: 'inline-block' }}>
      {/* 最背面：極太の黒外フチ＋ドロップシャドウ */}
      <span
        aria-hidden
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          color: '#020617',
          WebkitTextStroke: `${outerStroke}px #020617`,
          paintOrder: 'stroke fill',
          textShadow: '0 10px 26px rgba(0,0,0,0.98), 6px 6px 0 #020617',
          userSelect: 'none',
        }}
      >
        {text}
      </span>
      {/* 前面：赤文字は白の内フチ付き、白・黄文字は鮮やかな塗り */}
      <span
        style={{
          position: 'relative',
          color: fillColor,
          WebkitTextStroke: hasWhiteInner ? `${innerStroke}px #ffffff` : `${Math.round(innerStroke * 0.45)}px #020617`,
          paintOrder: 'stroke fill',
        }}
      >
        {text}
      </span>
    </span>
  );
};

const renderImpactThumbLine = (
  raw: string,
  outerStroke = 28,
  innerStroke = 12
): React.ReactNode => {
  const regex = /(\[\[[^\]]+\]\]|\{\{[^}]+\}\})/g;
  const parts = raw.split(regex).filter(Boolean);
  return parts.map((part, idx) => {
    if (part.startsWith('[[') && part.endsWith(']]')) {
      return (
        <ImpactThumbToken
          key={idx}
          text={part.slice(2, -2)}
          variant="red"
          outerStroke={outerStroke}
          innerStroke={innerStroke}
        />
      );
    }
    if (part.startsWith('{{') && part.endsWith('}}')) {
      return (
        <ImpactThumbToken
          key={idx}
          text={part.slice(2, -2)}
          variant="yellow"
          outerStroke={outerStroke}
          innerStroke={innerStroke}
        />
      );
    }
    return (
      <ImpactThumbToken
        key={idx}
        text={part}
        variant="white"
        outerStroke={outerStroke}
        innerStroke={innerStroke}
      />
    );
  });
};

const LongThumbnail16x9: React.FC<{ timeline: TimelineData }> = ({ timeline }) => {
  const firstScene = timeline.scenes[0];
  const titleCard = firstScene?.title_card;
  const compareScene = timeline.scenes.find(
    (s) => s.visual_type === 'cross_section_new'
  );
  const isSpace = Boolean(
    timeline.meta.series_header?.includes('宇宙') ||
      timeline.meta.series_header?.includes('科学') ||
      timeline.meta.id.startsWith('sp')
  );
  const isAiLab = Boolean(
    timeline.meta.series_header?.includes('AI') ||
      timeline.meta.id.startsWith('ai')
  );
  const useImpactSandwich = Boolean(titleCard?.thumb_top || isSpace || isAiLab);

  if (useImpactSandwich) {
    const topRaw = titleCard?.thumb_top || titleCard?.line1 || timeline.meta.title.slice(0, 14);
    const bottomRaw = titleCard?.thumb_bottom || titleCard?.line2 || '{{何が}}[[起こる!?]]';
    const topPlainLen = topRaw.replace(/\[\[|\]\]|\{\{|\}\}/g, '').length;
    const bottomPlainLen = bottomRaw.replace(/\[\[|\]\]|\{\{|\}\}/g, '').length;
    const topFontSize = topPlainLen <= 12 ? 128 : topPlainLen <= 15 ? 112 : 96;
    const bottomFontSize = bottomPlainLen <= 7 ? 176 : bottomPlainLen <= 10 ? 144 : 114;

    return (
      <AbsoluteFill style={{ backgroundColor: '#02040a', fontFamily: FONT_FAMILY, overflow: 'hidden' }}>
        {/* 全面フルブリード高精細ビジュアル（中央を100%鮮やかに見せる） */}
        <Img
          src={staticFile(firstScene?.image || 'images/space/long_space_blackhole_16x9.jpg')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: 'brightness(1.04) contrast(1.12) saturate(1.18)',
          }}
        />
        {/* 上下のみ暗めビネット（文字の視認性を極限まで上げつつ中央は完全にクリア） */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(2,6,18,0.82) 0%, rgba(2,6,18,0.18) 24%, rgba(2,6,18,0.0) 50%, rgba(2,6,18,0.22) 74%, rgba(2,6,18,0.88) 100%)',
          }}
        />

        {/* 中央比較用の極太赤矢印（白フチ＋黒外フチ） */}
        {titleCard?.thumb_arrow && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '40%',
              transform: 'translate(-50%, -50%)',
              filter: 'drop-shadow(0 10px 22px rgba(0,0,0,0.95))',
            }}
          >
            <svg width="210" height="140" viewBox="0 0 210 140">
              <polygon
                points="16,44 120,44 120,16 196,70 120,124 120,96 16,96"
                fill="#020617"
                stroke="#020617"
                strokeWidth="22"
                strokeLinejoin="round"
              />
              <polygon
                points="16,44 120,44 120,16 196,70 120,124 120,96 16,96"
                fill="#ff1e2d"
                stroke="#ffffff"
                strokeWidth="9"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}

        {/* 上段：極太ゴシック＋斜体＋白・赤(二重フチ)・黄 3色インパクト見出し */}
        <div
          style={{
            position: 'absolute',
            top: 26,
            left: 32,
            right: 32,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            transform: 'skewX(-7deg)',
          }}
        >
          <div
            style={{
              fontSize: topFontSize,
              lineHeight: 1.05,
              fontWeight: 900,
              letterSpacing: -2,
              whiteSpace: 'nowrap',
            }}
          >
            {renderImpactThumbLine(topRaw, 28, 12)}
          </div>
        </div>

        {/* 下段：超特大フック（右下YouTube再生時間バッジを避けてやや左寄せ〜中央配置） */}
        <div
          style={{
            position: 'absolute',
            bottom: 24,
            left: 36,
            right: 110,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            transform: 'skewX(-8deg)',
          }}
        >
          <div
            style={{
              fontSize: bottomFontSize,
              lineHeight: 1.02,
              fontWeight: 900,
              letterSpacing: -3,
              whiteSpace: 'nowrap',
            }}
          >
            {renderImpactThumbLine(bottomRaw, 34, 14)}
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ backgroundColor: '#04070f', fontFamily: FONT_FAMILY, overflow: 'hidden' }}>
      <Img
        src={staticFile(firstScene?.image || 'images/photo_winter_icy_road.jpg')}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          filter: 'brightness(0.32) contrast(1.25) saturate(1.2)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 22% 30%, rgba(244,63,94,0.28) 0%, transparent 45%), radial-gradient(circle at 78% 70%, rgba(163,230,53,0.25) 0%, transparent 48%), linear-gradient(90deg, rgba(4,7,15,0.94) 0%, rgba(4,7,15,0.72) 55%, rgba(4,7,15,0.35) 100%)',
        }}
      />

      {/* 左側：斜めネオンポップ超特大見出し */}
      <div
        style={{
          position: 'absolute',
          top: 70,
          bottom: 70,
          left: 70,
          width: 1060,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 18,
          transform: 'rotate(-4.5deg) skewX(-5deg)',
        }}
      >
        <div
          style={{
            alignSelf: 'flex-start',
            padding: '12px 42px',
            backgroundColor: 'rgba(5,8,18,0.95)',
            border: '4px solid #a3e635',
            boxShadow: '0 0 28px rgba(163,230,53,0.65)',
            color: '#ffffff',
            fontSize: 44,
            fontWeight: 900,
            letterSpacing: 3,
          }}
        >
          {titleCard?.eyebrow || '⚠ 保存版・完全解説'}
        </div>

        <div
          style={{
            fontSize: 112,
            lineHeight: 1.08,
            fontWeight: 900,
            color: '#ff3b7f',
            WebkitTextStroke: '16px #020617',
            paintOrder: 'stroke fill',
            textShadow:
              '0 0 6px #020617, 5px 5px 0 #020617, -3px -3px 0 #020617, 0 0 28px rgba(255,59,127,0.95), 0 12px 28px rgba(0,0,0,0.98)',
          }}
        >
          {titleCard?.line1 || '冬タイヤの真実'}
        </div>

        <div
          style={{
            fontSize: 124,
            lineHeight: 1.08,
            fontWeight: 900,
            color: '#facc15',
            WebkitTextStroke: '20px #020617',
            paintOrder: 'stroke fill',
            textShadow:
              '0 0 8px #020617, 6px 6px 0 #020617, -3px -3px 0 #020617, 0 0 36px rgba(250,204,21,0.85), 0 14px 32px rgba(0,0,0,0.98)',
          }}
        >
          {titleCard?.line2 || '寿命・履き潰し・法律'}
        </div>

        <div
          style={{
            alignSelf: 'flex-start',
            padding: '16px 46px',
            borderRadius: 16,
            background: 'linear-gradient(90deg, #dc2626 0%, #ea580c 100%)',
            border: '4px solid #fef08a',
            boxShadow: '0 12px 32px rgba(0,0,0,0.85)',
            color: '#ffffff',
            WebkitTextStroke: '5px #020617',
            paintOrder: 'stroke fill',
            fontSize: 54,
            fontWeight: 900,
            letterSpacing: 2,
          }}
        >
          {titleCard?.accent || 'これ1本で完全理解'}
        </div>
      </div>

      {/* 右側：ビジュアルカード＋チャンネルバッジ */}
      <div
        style={{
          position: 'absolute',
          top: 80,
          right: 68,
          width: 710,
          bottom: 80,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 26,
        }}
      >
        {(() => {
          const isSpace = Boolean(
            timeline.meta.series_header?.includes('宇宙') ||
              timeline.meta.series_header?.includes('科学') ||
              timeline.meta.id.startsWith('sp')
          );
          const isTireCompare =
            !isSpace && compareScene?.visual_type === 'cross_section_new' && compareScene?.image?.includes('tire');
          return (
            <>
              <div
                style={{
                  width: 680,
                  height: 540,
                  borderRadius: 32,
                  overflow: 'hidden',
                  border: isSpace ? '6px solid #a855f7' : '6px solid #facc15',
                  boxShadow: isSpace
                    ? '0 0 40px rgba(168,85,247,0.5), 0 24px 70px rgba(0,0,0,0.9)'
                    : '0 0 36px rgba(250,204,21,0.45), 0 24px 70px rgba(0,0,0,0.9)',
                  position: 'relative',
                }}
              >
                <Img
                  src={staticFile(
                    compareScene?.image || firstScene?.image || 'images/tire_cross_section_compare.jpg'
                  )}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                {isTireCompare && (
                  <>
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 18,
                        left: 18,
                        padding: '10px 24px',
                        borderRadius: 14,
                        backgroundColor: 'rgba(8,145,178,0.95)',
                        color: '#ffffff',
                        fontSize: 32,
                        fontWeight: 900,
                      }}
                    >
                      新品（柔軟）
                    </div>
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 18,
                        right: 18,
                        padding: '10px 24px',
                        borderRadius: 14,
                        backgroundColor: 'rgba(225,29,72,0.95)',
                        color: '#ffffff',
                        fontSize: 32,
                        fontWeight: 900,
                      }}
                    >
                      経年劣化（硬化）
                    </div>
                  </>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  padding: '12px 32px 12px 16px',
                  borderRadius: 999,
                  backgroundColor: 'rgba(5,8,18,0.94)',
                  border: isSpace ? '4px solid #a855f7' : '4px solid #facc15',
                  boxShadow: isSpace
                    ? '0 0 24px rgba(168,85,247,0.55)'
                    : '0 0 24px rgba(250,204,21,0.45)',
                }}
              >
                <Img
                  src={staticFile(
                    isSpace ? 'images/space/space_lab_icon.jpg' : 'images/meritor_dog_icon.jpg'
                  )}
                  style={{ width: 84, height: 84, borderRadius: '50%', objectFit: 'cover' }}
                />
                <span style={{ color: '#ffffff', fontSize: 42, fontWeight: 900 }}>
                  {isSpace ? '宇宙・科学ラボ' : 'Meritor 解説'}
                </span>
              </div>
            </>
          );
        })()}
      </div>
    </AbsoluteFill>
  );
};

const LongSceneStage: React.FC<{ scene: TimelineScene; isSpace?: boolean }> = ({
  scene,
  isSpace: isSpaceProp = false,
}) => {
  const isSpace = isSpaceProp || scene.id.startsWith('lg07_');
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isOddScene = (scene.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 2) === 1;
  const zoom = isSpace
    ? interpolate(frame, [0, scene.duration_frames], isOddScene ? [1.14, 1.02] : [1.02, 1.14], {
        extrapolateRight: 'clamp',
      })
    : interpolate(frame, [0, scene.duration_frames], [1.0, 1.06], {
        extrapolateRight: 'clamp',
      });
  const panX = isSpace
    ? interpolate(frame, [0, scene.duration_frames], isOddScene ? [22, -22] : [-22, 22], {
        extrapolateRight: 'clamp',
      })
    : 0;
  const panY = isSpace
    ? interpolate(frame, [0, scene.duration_frames], isOddScene ? [-14, 14] : [14, -14], {
        extrapolateRight: 'clamp',
      })
    : 0;
  const enter = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });

  const hasRightPanel =
    Boolean(scene.hud) ||
    Boolean(scene.points && scene.points.length > 0) ||
    scene.visual_type === 'groove_gauge' ||
    scene.visual_type === 'downsize_diagram' ||
    scene.visual_type === 'law_fines_table' ||
    scene.visual_type === 'outro_cta';

  const isWarning =
    scene.visual_type === 'cross_section_old' ||
    scene.visual_type === 'summer_cons_rain' ||
    scene.visual_type === 'summer_cons_heat' ||
    scene.visual_type === 'law_fines_table';

  const accent = isWarning ? '#f59e0b' : '#22d3ee';

  const mediaZoom = scene.video?.includes('flow_car29_glue_xray')
    ? zoom * 1.26
    : scene.video?.includes('flow_long07_')
      ? zoom * 1.06
      : zoom;

  const commonMediaTransform =
    scene.visual_type === 'cross_section_new'
      ? `scale(${mediaZoom * 1.12}) translateX(10%)`
      : scene.visual_type === 'cross_section_old'
        ? `scale(${mediaZoom * 1.12}) translateX(-10%)`
        : `scale(${mediaZoom})`;

  return (
    <AbsoluteFill style={{ backgroundColor: '#060d1a', fontFamily: FONT_FAMILY }}>
      {/* 背景レイヤー（宇宙長尺 isSpace の場合は常に1920x1080フルスクリーン＋ダイナミックカメラワーク） */}
      {scene.video && (!hasRightPanel || isSpace) ? (
        <Loop
          durationInFrames={Math.max(
            1,
            Math.round(
              fps *
                (scene.video.includes('flow_sp21_andromeda_collide')
                  ? 5
                  : scene.video.includes('flow_sp24_light_speed_slow')
                    ? 7
                    : scene.video.includes('flow_long07_bridgestone')
                      ? 5
                      : scene.video.includes('flow_long07_yokohama')
                        ? 6.5
                        : scene.video.includes('flow_long07_dunlop')
                          ? 8.5
                          : scene.video.includes('flow_long07_toyo')
                            ? 6.2
                            : 8)
            )
          )}
        >
          <OffthreadVideo
            src={staticFile(scene.video)}
            startFrom={
              scene.video.includes('flow_spl03_air_snow')
                ? Math.round(fps * 11)
                : scene.video.includes('flow_sp21_andromeda_collide')
                  ? Math.round(fps * 14)
                  : scene.video.includes('flow_spl04_stephenson_star')
                    ? Math.round(fps * 10.5)
                    : scene.video.includes('flow_long07_bridgestone')
                      ? Math.round(fps * 2.0)
                      : scene.video.includes('flow_long07_yokohama')
                        ? Math.round(fps * 0.5)
                        : scene.video.includes('flow_long07_toyo')
                          ? Math.round(fps * 1.2)
                          : 0
            }
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: isSpace ? 'brightness(0.86)' : 'brightness(0.62)',
              transform: isSpace ? `scale(${mediaZoom}) translate(${panX}px, ${panY}px)` : `scale(${mediaZoom})`,
            }}
          />
        </Loop>
      ) : (
        <Img
          src={staticFile(scene.image)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: isSpace
              ? 'brightness(0.86)'
              : hasRightPanel
                ? 'brightness(0.22) blur(22px)'
                : 'brightness(0.62)',
            transform: isSpace
              ? `scale(${zoom}) translate(${panX}px, ${panY}px)`
              : `scale(${!isSpace && hasRightPanel ? 1.12 : zoom})`,
          }}
        />
      )}

      {/* 宇宙空間の星屑パーティクル＆リアルタイム・シミュレーション映像 */}
      {isSpace && <SpaceStarfieldOverlay frame={frame} />}
      {isSpace && (
        <SpaceSimulationOverlay
          sceneId={scene.id}
          frame={frame}
          durationFrames={scene.duration_frames}
        />
      )}

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: isSpace
            ? 'linear-gradient(180deg, rgba(6,13,26,0.52) 0%, rgba(6,13,26,0.04) 24%, rgba(6,13,26,0.06) 70%, rgba(6,13,26,0.88) 100%)'
            : 'linear-gradient(180deg, rgba(6,13,26,0.72) 0%, rgba(6,13,26,0.18) 22%, rgba(6,13,26,0.28) 72%, rgba(6,13,26,0.92) 100%)',
        }}
      />

      {/* ドキュメンタリーステージ（宇宙長尺はセンターを空けて映像主役、クルマ長尺は2カラム） */}
      {hasRightPanel ? (
        <div
          style={{
            position: 'absolute',
            top: isSpace ? 114 : 124,
            left: isSpace ? 54 : 64,
            right: isSpace ? 54 : 64,
            bottom: 236,
            display: 'flex',
            gap: 44,
            alignItems: isSpace ? 'flex-start' : 'center',
            justifyContent: 'flex-start',
          }}
        >
          {/* 左側ビジュアル枠（クルマ長尺など非宇宙チャンネルのみ表示） */}
          {!isSpace && (
          <div
            style={{
              flex: '0 0 52%',
              height: '100%',
              borderRadius: 28,
              overflow: 'hidden',
              border: `3px solid ${accent}`,
              boxShadow: '0 24px 60px rgba(0,0,0,0.65)',
              position: 'relative',
              transform: `scale(${interpolate(enter, [0, 1], [0.96, 1])})`,
            }}
          >
            {scene.video ? (
              <Loop
                durationInFrames={Math.max(
                  1,
                  Math.round(
                    fps *
                      (scene.video.includes('flow_sp21_andromeda_collide')
                        ? 5
                        : scene.video.includes('flow_sp24_light_speed_slow')
                          ? 7
                          : 8)
                  )
                )}
              >
                <OffthreadVideo
                  src={staticFile(scene.video)}
                  startFrom={
                    scene.video.includes('flow_spl03_air_snow')
                      ? Math.round(fps * 11)
                      : scene.video.includes('flow_sp21_andromeda_collide')
                        ? Math.round(fps * 14)
                        : scene.video.includes('flow_spl04_stephenson_star')
                          ? Math.round(fps * 10.5)
                          : 0
                  }
                  muted
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    transform: commonMediaTransform,
                  }}
                />
              </Loop>
            ) : (
              <Img
                src={staticFile(scene.image)}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: commonMediaTransform,
                }}
              />
            )}
            {!isSpace &&
              (scene.visual_type === 'cross_section_new' ||
                scene.visual_type === 'cross_section_old') && (
              <div
                style={{
                  position: 'absolute',
                  top: 22,
                  left: 22,
                  padding: '10px 24px',
                  borderRadius: 999,
                  backgroundColor:
                    scene.visual_type === 'cross_section_new'
                      ? 'rgba(8,145,178,0.94)'
                      : 'rgba(217,119,6,0.94)',
                  color: '#ffffff',
                  fontSize: 28,
                  fontWeight: 900,
                }}
              >
                {scene.visual_type === 'cross_section_new'
                  ? '◀ 新品：柔軟ゴム＋深いサイプ'
                  : '経年劣化：硬化＋浅い溝 ▶'}
              </div>
            )}
          </div>
          )}

          {/* 右側（宇宙長尺時は全画面前面オーバーレイ）データ・解説パネル */}
          <div
            style={{
              flex: 1,
              maxWidth: isSpace ? 1480 : undefined,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: isSpace ? 26 : 20,
            }}
          >
            {scene.hud && (
              <div
                style={{
                  padding: isSpace ? '36px 44px' : '32px 34px',
                  borderRadius: 28,
                  backgroundColor: isSpace ? 'rgba(6,13,26,0.74)' : 'rgba(15,23,42,0.92)',
                  backdropFilter: isSpace ? 'blur(10px)' : undefined,
                  border: `2px solid ${accent}`,
                  boxShadow: isSpace ? '0 20px 60px rgba(0,0,0,0.65)' : undefined,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    marginBottom: 18,
                  }}
                >
                  <span style={{ color: '#f8fafc', fontSize: isSpace ? 42 : 32, fontWeight: 900 }}>
                    {isSpace ? scene.hud.label : `${scene.hud.label}｜ゴム硬度目安`}
                  </span>
                  <span style={{ color: accent, fontSize: isSpace ? 68 : 54, fontWeight: 900 }}>
                    {Math.round(
                      interpolate(enter, [0, 1], [isSpace ? 0 : 30, scene.hud.hardness])
                    )}
                  </span>
                </div>
                <div
                  style={{
                    position: 'relative',
                    height: isSpace ? 30 : 26,
                    borderRadius: 15,
                    backgroundColor: 'rgba(255,255,255,0.14)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${interpolate(
                        scene.hud.hardness,
                        isSpace ? [0, 100] : [30, 75],
                        isSpace ? [5, 100] : [10, 100],
                        {
                          extrapolateLeft: 'clamp',
                          extrapolateRight: 'clamp',
                        }
                      )}%`,
                      height: '100%',
                      background: isWarning
                        ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
                        : 'linear-gradient(90deg, #06b6d4, #22d3ee)',
                    }}
                  />
                  {!isSpace && (
                    <div
                      style={{
                        position: 'absolute',
                        left: '66.6%',
                        top: 0,
                        bottom: 0,
                        width: 4,
                        backgroundColor: '#ffffff',
                      }}
                    />
                  )}
                </div>
                {isSpace ? (
                  <div
                    style={{
                      marginTop: 20,
                      fontSize: 36,
                      color: accent,
                      fontWeight: 900,
                      lineHeight: 1.45,
                    }}
                  >
                    {scene.hud.status}
                  </div>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginTop: 14,
                      fontSize: 24,
                      color: '#cbd5e1',
                      fontWeight: 700,
                    }}
                  >
                    <span>柔らかい（密着）</span>
                    <span style={{ color: '#fca5a5' }}>▲ 硬度60の壁</span>
                    <span style={{ color: accent, fontWeight: 900 }}>
                      {scene.hud.status}
                    </span>
                  </div>
                )}
              </div>
            )}

            {scene.visual_type === 'groove_gauge' && (
              <div
                style={{
                  padding: '30px 32px',
                  borderRadius: 26,
                  backgroundColor: 'rgba(15,23,42,0.92)',
                  border: '2px solid rgba(56,189,248,0.65)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 24,
                }}
              >
                <div style={{ color: '#38bdf8', fontSize: 32, fontWeight: 900 }}>
                  溝の深さ：車検基準と冬タイヤ限界の差
                </div>
                {[
                  { label: '新品（100%）', mm: '約9〜10mm', pct: 100, c: '#22d3ee' },
                  { label: '冬タイヤ限界（50%）', mm: '約4.5〜5mm', pct: 50, c: '#f59e0b' },
                  { label: '車検基準（スリップサイン）', mm: '1.6mm', pct: 18, c: '#ef4444' },
                ].map((b, i) => (
                  <div key={i}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        color: '#f8fafc',
                        fontSize: 26,
                        fontWeight: 800,
                        marginBottom: 8,
                      }}
                    >
                      <span>{b.label}</span>
                      <span style={{ color: b.c }}>{b.mm}</span>
                    </div>
                    <div
                      style={{
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: 'rgba(255,255,255,0.12)',
                      }}
                    >
                      <div
                        style={{
                          width: `${interpolate(enter, [0, 1], [0, b.pct])}%`,
                          height: '100%',
                          borderRadius: 12,
                          backgroundColor: b.c,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {scene.visual_type === 'downsize_diagram' && (
              <div
                style={{
                  padding: '30px 32px',
                  borderRadius: 26,
                  backgroundColor: 'rgba(15,23,42,0.92)',
                  border: '2px solid rgba(34,211,238,0.65)',
                  textAlign: 'center',
                }}
              >
                <div style={{ color: '#38bdf8', fontSize: 32, fontWeight: 900, marginBottom: 20 }}>
                  外径は変えずホイールを小さく＝ゴム厚UP！
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
                  <div>
                    <svg width="200" height="200" viewBox="0 0 260 260">
                      <circle cx="130" cy="130" r="120" fill="#1e293b" stroke="#64748b" strokeWidth="10" />
                      <circle cx="130" cy="130" r="88" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="6" />
                      <circle cx="130" cy="130" r="26" fill="#334155" />
                      <text x="130" y="138" textAnchor="middle" fill="#ffffff" fontSize="24" fontWeight="900">大</text>
                    </svg>
                    <div style={{ color: '#cbd5e1', fontSize: 26, fontWeight: 800 }}>純正サイズ</div>
                  </div>
                  <div style={{ color: '#fbbf24', fontSize: 48, fontWeight: 900 }}>▶</div>
                  <div>
                    <svg width="200" height="200" viewBox="0 0 260 260">
                      <circle cx="130" cy="130" r="120" fill="#0f172a" stroke="#22d3ee" strokeWidth="12" />
                      <circle cx="130" cy="130" r="64" fill="#e2e8f0" stroke="#38bdf8" strokeWidth="6" />
                      <circle cx="130" cy="130" r="22" fill="#0f172a" />
                      <text x="130" y="138" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="900">小</text>
                    </svg>
                    <div style={{ color: '#22d3ee', fontSize: 26, fontWeight: 900 }}>インチダウン</div>
                  </div>
                </div>
              </div>
            )}

            {scene.visual_type === 'law_fines_table' && (
              <div
                style={{
                  padding: '28px 30px',
                  borderRadius: 26,
                  backgroundColor: 'rgba(15,23,42,0.92)',
                  border: '2px solid rgba(245,158,11,0.7)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                }}
              >
                <div style={{ color: '#fbbf24', fontSize: 30, fontWeight: 900 }}>
                  雪道の主な交通違反と反則金（普通車目安）
                </div>
                {[
                  { t: 'ノーマルタイヤで雪道走行', v: '反則金 6,000円（滑り止め義務違反）', c: '#f59e0b' },
                  { t: 'チェーン規制区間で未装着', v: '反則金 7,000円＋2点（冬タイヤでもNG）', c: '#ef4444' },
                  { t: '残り溝50%未満で走行', v: '滑り止め不十分・違反対象リスク', c: '#fb923c' },
                ].map((r, i) => (
                  <div
                    key={i}
                    style={{
                      padding: '16px 20px',
                      borderRadius: 16,
                      backgroundColor: 'rgba(30,41,59,0.88)',
                      borderLeft: `8px solid ${r.c}`,
                    }}
                  >
                    <div style={{ color: '#f8fafc', fontSize: 24, fontWeight: 800 }}>{r.t}</div>
                    <div style={{ color: r.c, fontSize: 28, fontWeight: 900 }}>{r.v}</div>
                  </div>
                ))}
              </div>
            )}

            {scene.chart && (
              <div
                style={{
                  padding: '28px 30px',
                  borderRadius: 26,
                  backgroundColor: 'rgba(10,18,34,0.93)',
                  border: '3px solid rgba(56,189,248,0.78)',
                  boxShadow: '0 18px 48px rgba(0,0,0,0.55)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 18,
                }}
              >
                <div style={{ color: '#fbbf24', fontSize: isSpace ? 42 : 32, fontWeight: 900, textAlign: 'center' }}>
                  📊 {scene.chart.title}
                </div>
                {scene.chart.subtitle && (
                  <div style={{ color: '#cbd5e1', fontSize: isSpace ? 28 : 22, fontWeight: 700, textAlign: 'center', marginTop: -8 }}>
                    {scene.chart.subtitle}
                  </div>
                )}
                {scene.chart.bars.map((bar, idx) => {
                  const maxVal = Math.max(1, ...scene.chart!.bars.map((b) => b.max ?? b.value));
                  const barSpring = spring({
                    frame: frame - 6 - idx * 7,
                    fps,
                    config: { damping: 16, stiffness: 120 },
                  });
                  const ratio = Math.min(1, Math.max(0.06, bar.value / (bar.max ?? maxVal)));
                  const widthPct = interpolate(barSpring, [0, 1], [0, ratio * 100], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  });
                  const palette = ['#ef4444', '#f59e0b', '#22d3ee', '#34d399'];
                  const barColor = bar.color ?? palette[idx % palette.length];
                  return (
                    <div key={idx}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                          marginBottom: 8,
                          gap: 12,
                        }}
                      >
                        <span style={{ color: '#f8fafc', fontSize: isSpace ? 34 : 25, fontWeight: 800 }}>
                          {bar.label}
                        </span>
                        <span style={{ color: barColor, fontSize: isSpace ? 38 : 28, fontWeight: 900, whiteSpace: 'nowrap' }}>
                          {bar.display}
                        </span>
                      </div>
                      <div
                        style={{
                          width: '100%',
                          height: isSpace ? 28 : 24,
                          borderRadius: 999,
                          backgroundColor: 'rgba(30,41,59,0.92)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${widthPct}%`,
                            height: '100%',
                            borderRadius: 999,
                            background: `linear-gradient(90deg, ${barColor}cc 0%, ${barColor} 100%)`,
                            boxShadow: `0 0 14px ${barColor}88`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {!scene.chart && scene.points && scene.points.length > 0 && (() => {
              const spaceFadeOut = isSpace
                ? interpolate(frame, [fps * 12, fps * 14], [1, 0], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })
                : 1;
              if (isSpace && spaceFadeOut <= 0.01) return null;
              return (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: isSpace ? 10 : 16,
                    maxWidth: isSpace ? 470 : undefined,
                    opacity: spaceFadeOut,
                  }}
                >
                  {scene.points.map((pt, i) => {
                    const pop = spring({
                      frame: frame - i * 8,
                      fps,
                      config: { damping: 16, stiffness: 140 },
                    });
                    return (
                      <div
                        key={i}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: isSpace ? 12 : 18,
                          padding: isSpace ? '10px 16px' : '22px 26px',
                          borderRadius: isSpace ? 14 : 22,
                          backgroundColor: isSpace ? 'rgba(6,13,26,0.62)' : 'rgba(15,23,42,0.92)',
                          borderLeft: isSpace ? `5px solid ${accent}` : `10px solid ${accent}`,
                          opacity: interpolate(pop, [0, 1], [0, 1]),
                          transform: `translateX(${interpolate(pop, [0, 1], [24, 0])}px)`,
                        }}
                      >
                        <span style={{ color: accent, fontSize: isSpace ? 20 : 32, fontWeight: 900 }}>
                          {isWarning ? '⚠' : '✔'}
                        </span>
                        <span style={{ color: '#f8fafc', fontSize: isSpace ? 20 : 28, fontWeight: 700, lineHeight: 1.35 }}>
                          {pt}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {scene.visual_type === 'outro_cta' && (
              isSpace ? (
                <div
                  style={{
                    position: 'absolute',
                    right: 0,
                    bottom: 0,
                    padding: '18px 26px',
                    borderRadius: 20,
                    backgroundColor: 'rgba(15,23,42,0.82)',
                    border: '2px solid rgba(56,189,248,0.65)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-end',
                    gap: 10,
                  }}
                >
                  <div style={{ color: '#22d3ee', fontSize: 22, fontWeight: 900 }}>
                    ご視聴ありがとうございました！
                  </div>
                  <div
                    style={{
                      padding: '10px 24px',
                      borderRadius: 999,
                      background: 'linear-gradient(90deg, #06b6d4, #22d3ee, #fbbf24)',
                      color: '#060d1a',
                      fontSize: 22,
                      fontWeight: 900,
                    }}
                  >
                    👍 高評価・チャンネル登録もよろしく！
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    padding: '36px 34px',
                    borderRadius: 28,
                    backgroundColor: 'rgba(15,23,42,0.92)',
                    border: '3px solid #22d3ee',
                    textAlign: 'center',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 22,
                  }}
                >
                  <div style={{ color: '#22d3ee', fontSize: 34, fontWeight: 900 }}>
                    ご視聴ありがとうございました！
                  </div>
                  <div style={{ color: '#ffffff', fontSize: 44, fontWeight: 900, lineHeight: 1.3 }}>
                    安全で快適なカーライフを
                    <br />
                    <span style={{ color: '#fbbf24' }}>楽しんでいきましょう！</span>
                  </div>
                  <div
                    style={{
                      padding: '18px 36px',
                      borderRadius: 999,
                      background: 'linear-gradient(90deg, #06b6d4, #22d3ee, #fbbf24)',
                      color: '#060d1a',
                      fontSize: 32,
                      fontWeight: 900,
                    }}
                  >
                    👍 高評価・チャンネル登録もよろしく！
                  </div>
                  <div style={{ color: '#fde68a', fontSize: 26, fontWeight: 800 }}>
                    💬 体験談や疑問はコメント欄で教えてください！
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      ) : (
        /* フルスクリーン・タイトルオープニング */
        scene.title_card && (
          <div
            style={{
              position: 'absolute',
              top: 160,
              left: 120,
              right: 120,
              bottom: 240,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 22,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                padding: '12px 36px',
                borderRadius: 999,
                background: 'linear-gradient(90deg, #dc2626, #f59e0b)',
                color: '#ffffff',
                fontSize: 36,
                fontWeight: 900,
                letterSpacing: 2,
              }}
            >
              {scene.title_card.eyebrow}
            </div>
            <div
              style={{
                padding: '38px 54px',
                borderRadius: 30,
                backgroundColor: 'rgba(6,13,26,0.84)',
                border: '3px solid rgba(56,189,248,0.8)',
              }}
            >
              <div style={{ fontSize: 78, fontWeight: 900, color: '#ffffff', marginBottom: 12 }}>
                {scene.title_card.line1}
              </div>
              <div style={{ fontSize: 60, fontWeight: 900, color: '#e0f2fe', marginBottom: 18 }}>
                {scene.title_card.line2}
              </div>
              <div
                style={{
                  display: 'inline-block',
                  padding: '10px 34px',
                  borderRadius: 16,
                  background: 'linear-gradient(90deg, #f59e0b, #fbbf24)',
                  color: '#0f172a',
                  fontSize: 64,
                  fontWeight: 900,
                }}
              >
                {scene.title_card.accent}
              </div>
            </div>
          </div>
        )
      )}

      {/* 下部シネマ字幕バー（16:9最適化） */}
      <div
        style={{
          position: 'absolute',
          bottom: 42,
          left: 120,
          right: 120,
          padding: '20px 36px',
          borderRadius: 20,
          backgroundColor: 'rgba(6,13,26,0.9)',
          border: '2px solid rgba(255,255,255,0.18)',
          textAlign: 'center',
          boxShadow: '0 14px 40px rgba(0,0,0,0.65)',
        }}
      >
        {scene.telop.split('\n').map((line, idx) => (
          <div
            key={idx}
            style={{
              fontSize: 42,
              lineHeight: 1.38,
              fontWeight: 900,
              color: '#ffffff',
              textShadow: '0 4px 12px rgba(0,0,0,0.95)',
            }}
          >
            {scene.highlight && line.includes(scene.highlight)
              ? line.split(scene.highlight).map((part, pIdx, arr) => (
                  <React.Fragment key={pIdx}>
                    {part}
                    {pIdx < arr.length - 1 && (
                      <span style={{ color: '#fbbf24' }}>{scene.highlight}</span>
                    )}
                  </React.Fragment>
                ))
              : line}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const LongVideo: React.FC<Props> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const totalFrames = Math.max(1, timeline.meta.total_frames);
  const isThumbFrame = frame < THUMB_FRAME_COUNT;

  const currentScene =
    timeline.scenes.find(
      (s) => frame >= s.start_frame && frame < s.start_frame + s.duration_frames
    ) || timeline.scenes[0];

  const isSleepDoc = timeline.meta.template === 'sleep_doc';

  const pickSceneSe = (scene: TimelineScene, idx: number): { file: string; vol: number } => {
    if (isSleepDoc) {
      return { file: 'audio/se_chime.wav', vol: idx === 0 ? 0.06 : 0.0 };
    }
    if (idx === 0) return { file: 'audio/se_impact.wav', vol: 0.28 };
    if (
      scene.visual_type === 'summer_cons_rain' ||
      scene.visual_type === 'summer_cons_heat' ||
      scene.visual_type === 'cross_section_old' ||
      scene.visual_type === 'law_fines_table'
    ) {
      return { file: 'audio/se_alert.wav', vol: 0.18 };
    }
    if (
      scene.visual_type === 'summer_pros' ||
      scene.visual_type === 'conclusion' ||
      scene.visual_type === 'outro_cta'
    ) {
      return { file: 'audio/se_chime.wav', vol: 0.20 };
    }
    return { file: 'audio/se_whoosh.wav', vol: 0.18 };
  };

  const isSpace = Boolean(
    timeline.meta.series_header?.includes('宇宙') || timeline.meta.id.startsWith('sp')
  );
  const isAiLab = Boolean(
    timeline.meta.series_header?.includes('AI') || timeline.meta.id.startsWith('ai')
  );
  const isFullStage = isSpace || isAiLab;

  return (
    <AbsoluteFill style={{ backgroundColor: '#060d1a', fontFamily: FONT_FAMILY }}>
      <Audio
        src={staticFile(
          isAiLab ? 'audio/bgm_ai_lab.mp3' : isSpace ? 'audio/bgm_space.mp3' : 'audio/bgm_meritor.mp3'
        )}
        loop
        volume={(f) =>
          interpolate(
            f,
            [0, 20, Math.max(21, totalFrames - 45), totalFrames],
            [0, 0.10, 0.10, 0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
          )
        }
      />

      {timeline.scenes.map((scene, idx) => {
        const se = pickSceneSe(scene, idx);
        return (
          <Sequence
            key={scene.id}
            from={scene.start_frame}
            durationInFrames={scene.duration_frames}
          >
            <LongSceneStage scene={scene} isSpace={isFullStage} />
            <Audio src={staticFile(scene.audio_file)} volume={1.0} />
            <Audio src={staticFile(se.file)} volume={se.vol} />
          </Sequence>
        );
      })}

      {/* 0〜1フレーム目：16:9カスタムサムネイル専用 */}
      {isThumbFrame && <LongThumbnail16x9 timeline={timeline} />}

      {/* 上部チャプターヘッダー＆ブランドバッジ */}
      {!isThumbFrame && (
        <>
          <div
            style={{
              position: 'absolute',
              top: 28,
              left: 64,
              padding: '10px 26px',
              borderRadius: 12,
              backgroundColor: 'rgba(15,23,42,0.9)',
              border: '2px solid rgba(56,189,248,0.75)',
              color: '#38bdf8',
              fontSize: 30,
              fontWeight: 900,
            }}
          >
            {currentScene?.badge ||
              (isAiLab ? '1分AI速報ラボ' : isSpace ? '宇宙・科学ラボ' : 'Meritor 完全解説')}
          </div>

          {currentScene?.source_tag && (
            <div
              style={{
                position: 'absolute',
                top: 96,
                left: 64,
                padding: '6px 18px',
                borderRadius: 8,
                backgroundColor: 'rgba(2,6,23,0.78)',
                border: '1px solid rgba(148,163,184,0.45)',
                color: '#cbd5e1',
                fontSize: 21,
                fontWeight: 700,
                letterSpacing: 0.5,
              }}
            >
              {currentScene.source_tag}
            </div>
          )}

          <div
            style={{
              position: 'absolute',
              top: 24,
              right: 64,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '8px 20px 8px 10px',
              borderRadius: 999,
              backgroundColor: 'rgba(15,23,42,0.9)',
              border: isAiLab
                ? '2px solid rgba(56,189,248,0.8)'
                : isSpace
                  ? '2px solid rgba(168,85,247,0.78)'
                  : '2px solid rgba(251,191,36,0.7)',
            }}
          >
            <Img
              src={staticFile(
                isAiLab
                  ? 'images/ai_lab_icon.jpg'
                  : isSpace
                    ? 'images/space/space_lab_icon.jpg'
                    : 'images/meritor_dog_icon.jpg'
              )}
              style={{ width: 44, height: 44, borderRadius: '50%', objectFit: 'cover' }}
            />
            <span style={{ color: '#f8fafc', fontSize: 24, fontWeight: 900 }}>
              {timeline.meta.series_header || 'Meritor'}
            </span>
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};
