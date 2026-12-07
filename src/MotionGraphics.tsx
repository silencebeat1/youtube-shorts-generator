import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

export type MotionTheme = 'car' | 'ai' | 'mystery' | 'space';

/**
 * 背景に常時動きを与えるアンビエント・モーショングラフィックス
 * - car: 雪・光のスピードライン・路面パーティクル
 * - ai: サイバースキャンライン・光パルス・デジタル粒子
 * - mystery: 動くサーチライト・浮遊するミステリー粒子・微細レーダー
 */
export const AmbientMotionOverlay: React.FC<{ theme: MotionTheme }> = ({ theme }) => {
  const frame = useCurrentFrame();

  if (theme === 'ai') {
    const scanY = (frame * 14) % 2100 - 150;
    const pulses = [0, 1, 2, 3, 4, 5];
    return (
      <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
        <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="aiScanGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0" />
              <stop offset="50%" stopColor="#22d3ee" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#a855f7" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* 縦にスキャンするネオン光帯 */}
          <rect x="0" y={scanY} width="1080" height="140" fill="url(#aiScanGrad)" />
          {/* 回路ライン上を走る光パケット */}
          {pulses.map((i) => {
            const x = 120 + i * 170;
            const y = ((frame * (7 + (i % 3) * 3) + i * 310) % 2000) - 80;
            const col = i % 2 === 0 ? '#22d3ee' : '#c084fc';
            return (
              <g key={i} opacity={0.55}>
                <line x1={x} y1={0} x2={x} y2={1920} stroke={col} strokeWidth="1.5" opacity="0.18" />
                <rect x={x - 3} y={y} width="6" height="46" rx="3" fill={col} />
                <circle cx={x} cy={y + 46} r="7" fill="#ffffff" opacity="0.9" />
              </g>
            );
          })}
        </svg>
      </AbsoluteFill>
    );
  }

  if (theme === 'mystery') {
    const beamAngle = Math.sin(frame * 0.035) * 18;
    const motes = Array.from({ length: 16 }, (_, i) => i);
    return (
      <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden', zIndex: 8 }}>
        <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
          <defs>
            <linearGradient id="searchlightGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.24" />
              <stop offset="65%" stopColor="#facc15" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* 現場をゆっくり照らすサーチライト */}
          <g transform={`translate(540, -60) rotate(${beamAngle})`}>
            <polygon points="-90,0 90,0 440,1450 -440,1450" fill="url(#searchlightGrad)" />
          </g>
          {/* 浮遊する光の塵・ミステリー粒子 */}
          {motes.map((i) => {
            const baseX = (i * 197 + 60) % 1020;
            const driftX = baseX + Math.sin(frame * 0.04 + i) * 28;
            const y = 1920 - ((frame * (1.6 + (i % 4) * 0.5) + i * 130) % 2020);
            const r = 2.5 + (i % 4) * 1.4;
            const op = 0.25 + 0.35 * Math.abs(Math.sin(frame * 0.06 + i));
            return (
              <circle key={i} cx={driftX} cy={y} r={r} fill="#fde047" opacity={op} />
            );
          })}
        </svg>
      </AbsoluteFill>
    );
  }

  if (theme === 'space') {
    const stars = Array.from({ length: 26 }, (_, i) => i);
    const meteors = [0, 1];
    return (
      <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
        <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
          {stars.map((i) => {
            const x = ((i * 197 + 60) % 1020) + 30;
            const y = ((i * 263 + frame * (0.4 + (i % 3) * 0.25)) % 1860) + 30;
            const twinkle = 0.25 + 0.65 * Math.abs(Math.sin(frame * 0.08 + i * 1.1));
            const r = 1.8 + (i % 4) * 1.1;
            const col = i % 3 === 0 ? '#67e8f9' : i % 3 === 1 ? '#e0e7ff' : '#c084fc';
            return <circle key={i} cx={x} cy={y} r={r} fill={col} opacity={twinkle} />;
          })}
          {meteors.map((m) => {
            const cycle = (frame + m * 65) % 130;
            const x1 = 1120 - cycle * 14;
            const y1 = 180 + m * 380 + cycle * 6.5;
            const op = cycle < 45 ? Math.sin((cycle / 45) * Math.PI) * 0.85 : 0;
            return (
              <line
                key={m}
                x1={x1}
                y1={y1}
                x2={x1 + 110}
                y2={y1 - 52}
                stroke="#67e8f9"
                strokeWidth="3"
                strokeLinecap="round"
                opacity={op}
              />
            );
          })}
        </svg>
      </AbsoluteFill>
    );
  }

  // Default: 'car' (Meritor) — 舞い落ちる冬粒子＋走る光のスピードライン
  const flakes = Array.from({ length: 18 }, (_, i) => i);
  const streaks = [0, 1, 2, 3];
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
        {/* 舞い落ちる雪・光の粒子 */}
        {flakes.map((i) => {
          const x = ((i * 173 + 40) % 1000) + Math.sin(frame * 0.045 + i * 1.3) * 32;
          const y = ((frame * (2.2 + (i % 4) * 0.8) + i * 140) % 2020) - 50;
          const r = 3 + (i % 3) * 2;
          const op = 0.22 + 0.28 * ((i % 3) / 2);
          return <circle key={i} cx={x} cy={y} r={r} fill="#e0f2fe" opacity={op} />;
        })}
        {/* 画面端を走るスピードライン */}
        {streaks.map((i) => {
          const y = 260 + i * 360;
          const x = ((frame * (22 + i * 5) + i * 420) % 1500) - 360;
          return (
            <rect
              key={i}
              x={x}
              y={y}
              width={220}
              height={3}
              rx={2}
              fill={i % 2 === 0 ? '#38bdf8' : '#fbbf24'}
              opacity={0.28}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/**
 * 音声リズムに合わせて動く洗練された波形バー（全チャンネル共通）
 */
export const VoiceWaveBar: React.FC<{
  accent?: string;
  bottom?: number;
}> = ({ accent = '#38bdf8', bottom = 520 }) => {
  const frame = useCurrentFrame();
  const bars = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div
      style={{
        position: 'absolute',
        bottom,
        left: 72,
        right: 152,
        height: 28,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        pointerEvents: 'none',
        opacity: 0.72,
        zIndex: 24,
      }}
    >
      {bars.map((i) => {
        const wave =
          0.25 +
          0.75 *
            Math.abs(
              Math.sin(frame * 0.28 + i * 0.65) * Math.cos(frame * 0.13 + i * 0.31)
            );
        const h = Math.round(6 + wave * 20);
        return (
          <div
            key={i}
            style={{
              width: 6,
              height: h,
              borderRadius: 999,
              backgroundColor: accent,
              boxShadow: `0 0 8px ${accent}99`,
            }}
          />
        );
      })}
    </div>
  );
};

/**
 * Meritor用：動く車＆タイヤ物理シミュレーション図解（SVGアニメーション）
 * - 回転するホイール＆動く路面ライン＋グリップ矢印＋リアルタイムゲージ
 */
export const CarMotionDiagram: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 130 } });

  const wheelRot = (frame * 14) % 360;
  const roadOffset = (frame * 16) % 120;
  const carBob = Math.sin(frame * 0.22) * 3;
  const pulse = 0.55 + 0.45 * Math.sin(frame * 0.2);
  const needleAngle = -55 + Math.sin(frame * 0.08) * 42 + 25;

  return (
    <div
      style={{
        position: 'absolute',
        top: 255,
        left: 44,
        right: 124,
        padding: '22px 24px',
        borderRadius: 28,
        backgroundColor: 'rgba(10, 18, 34, 0.88)',
        border: '3px solid rgba(56, 189, 248, 0.75)',
        boxShadow: '0 22px 56px rgba(0, 0, 0, 0.65)',
        transform: `scale(${interpolate(pop, [0, 1], [0.92, 1])})`,
        opacity: interpolate(pop, [0, 0.35, 1], [0, 1, 1]),
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10,
        }}
      >
        <span style={{ color: '#38bdf8', fontSize: 24, fontWeight: 900, letterSpacing: 1.5 }}>
          LIVE MOTION DIAGRAM
        </span>
        <span style={{ color: '#fbbf24', fontSize: 22, fontWeight: 800 }}>
          ● 路面グリップ解析中
        </span>
      </div>

      <svg width="100%" height="310" viewBox="0 0 840 310">
        {/* 背景グリッド */}
        {[0, 1, 2, 3, 4].map((i) => (
          <line
            key={i}
            x1="0"
            y1={40 + i * 55}
            x2="840"
            y2={40 + i * 55}
            stroke="rgba(56,189,248,0.14)"
            strokeWidth="1.5"
          />
        ))}

        {/* 動く路面＆センターライン */}
        <rect x="20" y="232" width="800" height="44" rx="10" fill="rgba(30,41,59,0.9)" />
        {Array.from({ length: 9 }, (_, i) => {
          const x = 840 - ((i * 120 + roadOffset) % 1080);
          return (
            <rect
              key={i}
              x={x}
              y="251"
              width="58"
              height="6"
              rx="3"
              fill="#38bdf8"
              opacity="0.65"
            />
          );
        })}

        {/* 走行するモダンSUVシルエット（SVG） */}
        <g transform={`translate(110, ${62 + carBob})`}>
          {/* 風の流線 */}
          <path
            d={`M ${-60 + (frame * 8) % 50},48 L 40,48`}
            stroke="#38bdf8"
            strokeWidth="3"
            opacity="0.6"
            strokeLinecap="round"
          />
          <path
            d={`M ${-90 + (frame * 11) % 60},86 L 20,86`}
            stroke="#fbbf24"
            strokeWidth="3"
            opacity="0.5"
            strokeLinecap="round"
          />
          {/* ボディ */}
          <path
            d="M 45,140 L 65,92 L 155,46 L 315,46 L 385,92 L 430,104 L 442,140 Z"
            fill="rgba(30, 58, 138, 0.85)"
            stroke="#38bdf8"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* ウィンドウ */}
          <path
            d="M 162,58 L 235,58 L 235,92 L 105,92 Z"
            fill="rgba(56, 189, 248, 0.35)"
            stroke="#7dd3fc"
            strokeWidth="2.5"
          />
          <path
            d="M 248,58 L 310,58 L 362,92 L 248,92 Z"
            fill="rgba(56, 189, 248, 0.35)"
            stroke="#7dd3fc"
            strokeWidth="2.5"
          />
          {/* ヘッドライト光線 */}
          <polygon
            points="436,112 560,82 560,152 436,128"
            fill="#fde047"
            opacity={0.18 * pulse}
          />
          {/* テールライト */}
          <rect x="44" y="102" width="16" height="14" rx="4" fill="#ef4444" opacity={0.7 + 0.3 * pulse} />

          {/* 前輪・後輪（回転アニメーション） */}
          {[128, 354].map((cx, wIdx) => (
            <g key={wIdx} transform={`translate(${cx}, 148)`}>
              <circle cx="0" cy="0" r="34" fill="#0f172a" stroke="#e2e8f0" strokeWidth="5" />
              <g transform={`rotate(${wheelRot})`}>
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <line
                    key={deg}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="-24"
                    stroke="#38bdf8"
                    strokeWidth="4"
                    transform={`rotate(${deg})`}
                  />
                ))}
              </g>
              <circle cx="0" cy="0" r="9" fill="#fbbf24" />
              {/* 接地点グリップ波紋 */}
              <ellipse
                cx="0"
                cy="34"
                rx={24 + pulse * 14}
                ry="6"
                fill="none"
                stroke="#22d3ee"
                strokeWidth="3"
                opacity={pulse}
              />
            </g>
          ))}
        </g>

        {/* 右上：リアルタイムメーターゲージ */}
        <g transform="translate(725, 118)">
          <circle cx="0" cy="0" r="76" fill="rgba(15,23,42,0.92)" stroke="#38bdf8" strokeWidth="4" />
          <path
            d="M -52,32 A 60,60 0 1,1 52,32"
            fill="none"
            stroke="rgba(148,163,184,0.3)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M -52,32 A 60,60 0 0,1 36,-48"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <g transform={`rotate(${needleAngle})`}>
            <line x1="0" y1="10" x2="0" y2="-52" stroke="#f43f5e" strokeWidth="6" strokeLinecap="round" />
          </g>
          <circle cx="0" cy="0" r="10" fill="#fbbf24" />
        </g>
      </svg>
    </div>
  );
};

/**
 * 1分AI速報ラボ用：MUSEコアから各ツールへ光パケットが飛び交う動くネットワーク図解
 */
export const AiNetworkDiagram: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 130 } });

  const pulse = 1 + 0.08 * Math.sin(frame * 0.16);
  const ringRot = (frame * 1.6) % 360;

  const nodes = [
    { x: 165, y: 82, label: 'MAIL', color: '#38bdf8' },
    { x: 675, y: 82, label: 'APP / SPACES', color: '#c084fc' },
    { x: 165, y: 248, label: 'BROWSER', color: '#34d399' },
    { x: 675, y: 248, label: 'SCHEDULE', color: '#fbbf24' },
  ];
  const cx = 420;
  const cy = 165;

  return (
    <div
      style={{
        position: 'absolute',
        top: 255,
        left: 44,
        right: 124,
        padding: '22px 24px',
        borderRadius: 28,
        backgroundColor: 'rgba(8, 13, 30, 0.90)',
        border: '3px solid rgba(34, 211, 238, 0.78)',
        boxShadow: '0 0 36px rgba(34, 211, 238, 0.28), 0 22px 56px rgba(0, 0, 0, 0.68)',
        transform: `scale(${interpolate(pop, [0, 1], [0.92, 1])})`,
        opacity: interpolate(pop, [0, 0.35, 1], [0, 1, 1]),
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 6,
        }}
      >
        <span style={{ color: '#22d3ee', fontSize: 24, fontWeight: 900, letterSpacing: 1.5 }}>
          ⚡ AI AGENT LIVE FLOW
        </span>
        <span style={{ color: '#c084fc', fontSize: 22, fontWeight: 800 }}>
          ● 自律実行中
        </span>
      </div>

      <svg width="100%" height="325" viewBox="0 0 840 325">
        {/* 接続ライン＋行き交う光パケット */}
        {nodes.map((n, idx) => {
          const t = ((frame * 0.028 + idx * 0.25) % 1);
          const px = cx + (n.x - cx) * t;
          const py = cy + (n.y - cy) * t;
          const tBack = ((frame * 0.024 + idx * 0.25 + 0.5) % 1);
          const bx = n.x + (cx - n.x) * tBack;
          const by = n.y + (cy - n.y) * tBack;
          return (
            <g key={idx}>
              <line
                x1={cx}
                y1={cy}
                x2={n.x}
                y2={n.y}
                stroke={n.color}
                strokeWidth="3.5"
                strokeDasharray="10 8"
                opacity="0.55"
              />
              {/* 往路パケット */}
              <circle cx={px} cy={py} r="9" fill={n.color} />
              <circle cx={px} cy={py} r="4" fill="#ffffff" />
              {/* 復路パケット */}
              <circle cx={bx} cy={by} r="7" fill="#ffffff" opacity="0.85" />
            </g>
          );
        })}

        {/* 周辺ツールノード */}
        {nodes.map((n, idx) => (
          <g key={idx} transform={`translate(${n.x}, ${n.y})`}>
            <rect
              x="-105"
              y="-34"
              width="210"
              height="68"
              rx="18"
              fill="rgba(15, 23, 42, 0.95)"
              stroke={n.color}
              strokeWidth="3.5"
            />
            <text
              x="0"
              y="9"
              textAnchor="middle"
              fill="#f8fafc"
              fontSize="24"
              fontWeight="900"
              fontFamily='"Noto Sans JP", sans-serif'
            >
              {n.label}
            </text>
          </g>
        ))}

        {/* 中央AIコア（回転リング＋発光パルス） */}
        <g transform={`translate(${cx}, ${cy})`}>
          <g transform={`rotate(${ringRot})`}>
            <circle
              cx="0"
              cy="0"
              r="94"
              fill="none"
              stroke="#22d3ee"
              strokeWidth="3"
              strokeDasharray="24 14"
              opacity="0.7"
            />
          </g>
          <g transform={`rotate(${-ringRot * 1.4})`}>
            <circle
              cx="0"
              cy="0"
              r="78"
              fill="none"
              stroke="#a855f7"
              strokeWidth="3"
              strokeDasharray="16 12"
              opacity="0.75"
            />
          </g>
          <circle
            cx="0"
            cy="0"
            r={62 * pulse}
            fill="rgba(34, 211, 238, 0.16)"
          />
          <circle
            cx="0"
            cy="0"
            r="58"
            fill="#0f172a"
            stroke="#38bdf8"
            strokeWidth="5"
          />
          <text
            x="0"
            y="11"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="32"
            fontWeight="900"
            letterSpacing="3"
            fontFamily='"Noto Sans JP", sans-serif'
          >
            AI CORE
          </text>
        </g>
      </svg>
    </div>
  );
};
