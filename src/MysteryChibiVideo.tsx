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
import { AmbientMotionOverlay, VoiceWaveBar } from './MotionGraphics';

interface Props {
  timeline: TimelineData;
}

const FONT_FAMILY =
  '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';

const COVER_FRAMES = 3; // 冒頭0.1秒（3フレーム）のみサムネ表紙を配置（スワイプ離脱なし＆YouTubeフレーム選択で一発指定可能）

const POSE_MAP: Record<string, string> = {
  explain: 'images/mystery/detective_explain.png',
  magnify: 'images/mystery/detective_magnify.png',
  point: 'images/mystery/detective_point.png',
  solved: 'images/mystery/detective_solved.png',
  cool_explain: 'images/mystery/cool_solved.png',
  cool_think: 'images/mystery/cool_think.png',
  cool_point: 'images/mystery/cool_think.png',
  cool_solved: 'images/mystery/cool_solved.png',
};

const SpeedLinesOverlay: React.FC<{ color?: string; opacity?: number }> = ({
  color = 'rgba(250, 204, 21, 0.35)',
  opacity = 0.75,
}) => {
  const frame = useCurrentFrame();
  const rot = (frame * 1.4) % 360;
  const rays = Array.from({ length: 28 }, (_, i) => i * (360 / 28));
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', opacity, overflow: 'hidden' }}>
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', inset: 0 }}
      >
        <g transform={`translate(540, 820) rotate(${rot})`}>
          {rays.map((deg, idx) => (
            <polygon
              key={idx}
              points="0,-160 18,-1350 -18,-1350"
              fill={color}
              transform={`rotate(${deg})`}
              opacity={idx % 2 === 0 ? 0.85 : 0.45}
            />
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const SparklesOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const spots = [
    { x: 140, y: 340, s: 1.0, phase: 0 },
    { x: 920, y: 310, s: 1.2, phase: 8 },
    { x: 860, y: 580, s: 0.9, phase: 16 },
    { x: 210, y: 780, s: 1.1, phase: 22 },
    { x: 760, y: 950, s: 1.0, phase: 4 },
    { x: 380, y: 260, s: 0.85, phase: 12 },
  ];
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {spots.map((sp, i) => {
        const pulse = 0.45 + 0.55 * Math.sin((frame + sp.phase) * 0.28);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: sp.x,
              top: sp.y,
              fontSize: 48 * sp.s,
              color: '#fde047',
              opacity: pulse,
              transform: `scale(${0.7 + pulse * 0.45}) rotate(${frame * 2}deg)`,
              textShadow: '0 0 18px rgba(250, 204, 21, 0.95)',
            }}
          >
            ✦
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const FloorplanCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 140 } });
  const pulse = 1 + 0.08 * Math.sin(frame * 0.25);

  return (
    <div
      style={{
        position: 'absolute',
        left: 36,
        top: 390,
        width: 560,
        backgroundColor: '#fef9e7',
        border: '5px solid #5c3d2e',
        borderRadius: 20,
        padding: '18px 20px 22px',
        boxShadow: '0 20px 44px rgba(0,0,0,0.72)',
        transform: `scale(${pop}) rotate(-1.5deg)`,
        fontFamily: FONT_FAMILY,
      }}
    >
      <div
        style={{
          fontSize: 30,
          fontWeight: 900,
          color: '#3b2416',
          textAlign: 'center',
          borderBottom: '3px solid #8b5e3c',
          paddingBottom: 8,
          marginBottom: 14,
          letterSpacing: 2,
        }}
      >
        📋 事件現場の見取り図
      </div>

      <svg width="510" height="400" viewBox="0 0 510 400">
        {/* 外枠 */}
        <rect x="12" y="12" width="486" height="376" fill="#fffdf5" stroke="#3b2416" strokeWidth="6" />
        {/* 左上：執事室 */}
        <rect x="12" y="12" width="180" height="175" fill="#f3ebd3" stroke="#3b2416" strokeWidth="4" />
        <text x="102" y="108" textAnchor="middle" fontSize="26" fontWeight="900" fill="#3b2416" fontFamily={FONT_FAMILY}>
          執事室
        </text>
        {/* 右上：書斎（密室） */}
        <rect x="260" y="12" width="238" height="190" fill="#fee2e2" stroke="#b91c1c" strokeWidth="5" />
        <text x="379" y="88" textAnchor="middle" fontSize="24" fontWeight="900" fill="#991b1b" fontFamily={FONT_FAMILY}>
          事件現場・書斎
        </text>
        <text x="379" y="138" textAnchor="middle" fontSize="34" fontWeight="900" fill="#dc2626" fontFamily={FONT_FAMILY}>
          【密室】
        </text>
        {/* 赤い強調丸 */}
        <ellipse
          cx="379"
          cy="126"
          rx={86 * pulse}
          ry={40 * pulse}
          fill="none"
          stroke="#ef4444"
          strokeWidth="6"
        />
        {/* 中央：廊下 */}
        <rect x="192" y="12" width="68" height="376" fill="#f8fafc" stroke="#3b2416" strokeWidth="3" strokeDasharray="8,6" />
        <text x="226" y="210" textAnchor="middle" fontSize="22" fontWeight="800" fill="#64748b" fontFamily={FONT_FAMILY}>
          廊下
        </text>
        {/* 左下：キッチン */}
        <rect x="12" y="187" width="180" height="201" fill="#f3ebd3" stroke="#3b2416" strokeWidth="4" />
        <text x="102" y="295" textAnchor="middle" fontSize="26" fontWeight="900" fill="#3b2416" fontFamily={FONT_FAMILY}>
          キッチン
        </text>
        {/* 右下：玄関ホール */}
        <rect x="260" y="202" width="238" height="186" fill="#f1f5f9" stroke="#3b2416" strokeWidth="4" />
        <text x="379" y="302" textAnchor="middle" fontSize="26" fontWeight="900" fill="#334155" fontFamily={FONT_FAMILY}>
          玄関ホール
        </text>
        {/* ドアマーク */}
        <line x1="260" y1="150" x2="260" y2="185" stroke="#dc2626" strokeWidth="10" />
      </svg>

      <div
        style={{
          marginTop: 10,
          backgroundColor: '#fef2f2',
          border: '2px solid #ef4444',
          borderRadius: 10,
          padding: '8px 12px',
          fontSize: 22,
          fontWeight: 900,
          color: '#b91c1c',
          textAlign: 'center',
        }}
      >
        🔑 書斎は内側から施錠されていた！
      </div>
    </div>
  );
};

const SuspectsCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 140 } });

  const SuspectSilhouette: React.FC<{
    label: string;
    role: string;
    alibi: string;
    accent: string;
  }> = ({ label, role, alibi, accent }) => (
    <div
      style={{
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        border: `4px solid ${accent}`,
        borderRadius: 20,
        padding: '16px 14px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        boxShadow: '0 14px 32px rgba(0,0,0,0.7)',
      }}
    >
      {/* スポットライト風シルエット */}
      <svg width="150" height="165" viewBox="0 0 150 165">
        <defs>
          <radialGradient id={`spot-${label}`} cx="50%" cy="25%" r="70%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.45" />
            <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="150" height="165" fill={`url(#spot-${label})`} rx="12" />
        <circle cx="75" cy="54" r="30" fill="#020617" stroke={accent} strokeWidth="3" />
        <path
          d="M28,155 C28,108 50,92 75,92 C100,92 122,108 122,155 Z"
          fill="#020617"
          stroke={accent}
          strokeWidth="3"
        />
        <circle cx="64" cy="50" r="4" fill="#ffffff" />
        <circle cx="86" cy="50" r="4" fill="#ffffff" />
      </svg>
      <div style={{ fontSize: 28, fontWeight: 900, color: accent, marginTop: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color: '#f8fafc', marginBottom: 8 }}>{role}</div>
      <div
        style={{
          fontSize: 20,
          fontWeight: 700,
          color: '#e2e8f0',
          backgroundColor: 'rgba(255,255,255,0.08)',
          borderRadius: 10,
          padding: '8px 10px',
          textAlign: 'center',
          lineHeight: 1.35,
          width: '100%',
        }}
      >
        {alibi}
      </div>
    </div>
  );

  return (
    <div
      style={{
        position: 'absolute',
        left: 28,
        top: 395,
        width: 590,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        transform: `scale(${pop})`,
        fontFamily: FONT_FAMILY,
      }}
    >
      <div
        style={{
          alignSelf: 'flex-start',
          backgroundColor: '#dc2626',
          color: '#ffffff',
          fontSize: 28,
          fontWeight: 900,
          padding: '6px 22px',
          borderRadius: 12,
          border: '3px solid #fef08a',
          boxShadow: '0 8px 20px rgba(0,0,0,0.6)',
        }}
      >
        👥 屋敷にいた容疑者は2人！
      </div>
      <div style={{ display: 'flex', gap: 14 }}>
        <SuspectSilhouette
          label="容疑者A"
          role="洋館の執事"
          alibi="「ドアの隙間から覗いた。9時55分はキッチンに！」"
          accent="#facc15"
        />
        <SuspectSilhouette
          label="容疑者B"
          role="謎の青年"
          alibi="「玄関で待っていただけ。書斎には行ってない！」"
          accent="#38bdf8"
        />
      </div>
    </div>
  );
};

const WatchClueCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 13, stiffness: 150 } });
  const sway = Math.sin(frame * 0.14) * 4;

  return (
    <div
      style={{
        position: 'absolute',
        left: 34,
        top: 390,
        width: 560,
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        border: '5px solid #facc15',
        borderRadius: 24,
        padding: '20px 22px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        boxShadow: '0 22px 50px rgba(0,0,0,0.8)',
        transform: `scale(${pop})`,
        fontFamily: FONT_FAMILY,
      }}
    >
      <div
        style={{
          backgroundColor: '#ef4444',
          color: '#ffffff',
          fontSize: 28,
          fontWeight: 900,
          padding: '6px 24px',
          borderRadius: 999,
          marginBottom: 12,
        }}
      >
        🔎 現場の決定的証拠
      </div>
      <Img
        src={staticFile('images/mystery/broken_watch.png')}
        style={{
          width: 280,
          height: 280,
          objectFit: 'contain',
          transform: `rotate(${sway}deg)`,
          filter: 'drop-shadow(0 12px 24px rgba(250, 204, 21, 0.45))',
        }}
      />
      <div
        style={{
          marginTop: 12,
          fontSize: 32,
          fontWeight: 900,
          color: '#fde047',
          textAlign: 'center',
        }}
      >
        割れて止まった懐中時計
      </div>
      <div
        style={{
          marginTop: 8,
          fontSize: 24,
          fontWeight: 800,
          color: '#ffffff',
          backgroundColor: 'rgba(239, 68, 68, 0.25)',
          border: '2px solid #f87171',
          borderRadius: 12,
          padding: '10px 14px',
          textAlign: 'center',
          lineHeight: 1.4,
        }}
      >
        ⚠️ 床に【裏向き】で落ちていた！
        <br />
        外から文字盤の時刻は見えない…
      </div>
    </div>
  );
};

const CountdownTimerBadge: React.FC<{ durationFrames: number }> = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const elapsedSec = Math.floor(frame / fps);
  const remain = Math.max(0, 5 - elapsedSec);
  const subFrame = frame % fps;
  const tickBounce = subFrame < 6 ? 1 + (6 - subFrame) * 0.025 : 1;

  return (
    <div
      style={{
        position: 'absolute',
        top: 135,
        right: 36,
        backgroundColor: '#18181b',
        border: '5px solid #ef4444',
        borderRadius: 18,
        padding: '10px 26px',
        boxShadow: '0 0 28px rgba(239, 68, 68, 0.7), 0 10px 24px rgba(0,0,0,0.8)',
        transform: `scale(${tickBounce})`,
        fontFamily: 'monospace',
        fontSize: 58,
        fontWeight: 900,
        color: '#ffffff',
        letterSpacing: 3,
      }}
    >
      00:0{remain}
    </div>
  );
};

const ComicBurstBanner: React.FC<{
  text: string;
  sub?: string;
  color?: string;
  besideDetective?: boolean;
}> = ({ text, sub, color = '#facc15', besideDetective = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 180 } });
  const glowAlpha = 0.65 + (Math.sin(frame * 0.22) + 1) * 0.175;

  if (besideDetective) {
    return (
      <div
        style={{
          position: 'absolute',
          right: 28,
          top: 112,
          maxWidth: 430,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          transform: `scale(${pop}) rotate(4deg)`,
          fontFamily: FONT_FAMILY,
          zIndex: 32,
        }}
      >
        <div
          style={{
            padding: '8px 24px',
            borderRadius: 16,
            backgroundColor: 'rgba(185, 28, 28, 0.96)',
            border: '5px solid #fef08a',
            boxShadow: `0 10px 26px rgba(0,0,0,0.88), 0 0 28px rgba(250, 204, 21, ${glowAlpha})`,
            fontSize: 52,
            fontWeight: 900,
            color,
            WebkitTextStroke: '6px #020617',
            paintOrder: 'stroke fill',
            textAlign: 'center',
            lineHeight: 1.08,
            whiteSpace: 'nowrap',
          }}
        >
          {text}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: 24,
        right: 24,
        top: 260,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        transform: `scale(${pop}) rotate(-2.5deg)`,
        fontFamily: FONT_FAMILY,
        zIndex: 25,
      }}
    >
      <div
        style={{
          fontSize: 120,
          fontWeight: 900,
          color,
          WebkitTextStroke: '22px #020617',
          paintOrder: 'stroke fill',
          textShadow: `0 12px 30px rgba(0,0,0,0.95), 0 0 42px rgba(250, 204, 21, ${glowAlpha})`,
          textAlign: 'center',
          lineHeight: 1.05,
          letterSpacing: '0.02em',
        }}
      >
        {text}
      </div>
      {sub && (
        <div
          style={{
            marginTop: 12,
            backgroundColor: '#dc2626',
            color: '#ffffff',
            fontSize: 38,
            fontWeight: 900,
            padding: '10px 34px',
            borderRadius: 999,
            border: '4px solid #fef08a',
            boxShadow: '0 10px 26px rgba(0,0,0,0.85), 0 0 20px rgba(220,38,38,0.65)',
            textAlign: 'center',
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
};

const CulpritRevealStage: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slideIn = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const x = interpolate(slideIn, [0, 1], [-450, 0]);
  const shake = frame < 24 ? Math.sin(frame * 1.8) * 6 : 0;

  return (
    <div
      style={{
        position: 'absolute',
        left: 24,
        top: 470,
        width: 520,
        height: 820,
        transform: `translateX(${x + shake}px)`,
        zIndex: 12,
      }}
    >
      <Img
        src={staticFile('images/mystery/butler_suspect.png')}
        style={{
          width: 470,
          height: 780,
          objectFit: 'contain',
          filter: 'drop-shadow(0 18px 30px rgba(0,0,0,0.85))',
        }}
      />
      {/* 割れた懐中時計の証拠バッジ */}
      <div
        style={{
          position: 'absolute',
          left: 20,
          bottom: 20,
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          border: '4px solid #ef4444',
          borderRadius: 18,
          padding: '10px 18px',
          boxShadow: '0 12px 28px rgba(0,0,0,0.85)',
          fontFamily: FONT_FAMILY,
        }}
      >
        <Img
          src={staticFile('images/mystery/broken_watch.png')}
          style={{ width: 86, height: 86, objectFit: 'contain' }}
        />
        <div>
          <div style={{ fontSize: 22, fontWeight: 900, color: '#fca5a5' }}>決定的証拠</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: '#ffffff' }}>裏向きの懐中時計</div>
        </div>
      </div>
    </div>
  );
};

const MysteryThumbnailCover: React.FC<{ scene: TimelineScene; seriesHeader: string }> = ({
  scene,
  seriesHeader,
}) => {
  const frame = useCurrentFrame();
  const titleCard = scene.title_card;
  if (!titleCard) return null;

  const zoom = interpolate(frame, [0, Math.max(1, COVER_FRAMES)], [1, 1.04], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const fadeOut =
    COVER_FRAMES <= 6
      ? 1
      : interpolate(frame, [COVER_FRAMES - 6, COVER_FRAMES], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });

  const bgSrc = scene.image || 'images/mystery/bg_office.jpg';
  const isCyanTheme = scene.id.startsWith('m05_') || bgSrc.includes('blackout');
  const isEmeraldTheme = scene.id.startsWith('m06_') || bgSrc.includes('museum');
  const line2Color = isCyanTheme ? '#38bdf8' : isEmeraldTheme ? '#4ade80' : '#facc15';
  const eyebrowBg = isCyanTheme ? '#0284c7' : isEmeraldTheme ? '#059669' : '#dc2626';
  const coverPose = isCyanTheme
    ? 'images/mystery/cool_think.png'
    : scene.pose?.startsWith('cool_')
      ? 'images/mystery/cool_solved.png'
      : 'images/mystery/detective_point.png';

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#070b14',
        fontFamily: FONT_FAMILY,
        overflow: 'hidden',
        opacity: fadeOut,
        zIndex: 50,
      }}
    >
      <Img
        src={staticFile(bgSrc)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${zoom})`,
          filter: 'brightness(0.68) contrast(1.18) saturate(1.15)',
        }}
      />
      <SpeedLinesOverlay
        color={isCyanTheme ? 'rgba(56, 189, 248, 0.25)' : isEmeraldTheme ? 'rgba(74, 222, 128, 0.22)' : 'rgba(250, 204, 21, 0.25)'}
        opacity={0.55}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(6,10,20,0.84) 0%, rgba(6,10,20,0.16) 46%, rgba(6,10,20,0.88) 100%)',
        }}
      />

      {/* 中央タイトルブロック（極太黒縁取り・各話別カラー） */}
      <div
        style={{
          position: 'absolute',
          top: 460,
          left: 36,
          right: 36,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          transform: 'rotate(-3.5deg)',
          zIndex: 20,
        }}
      >
        <div
          style={{
            padding: '10px 38px',
            backgroundColor: eyebrowBg,
            border: '4px solid #fef08a',
            borderRadius: 16,
            color: '#ffffff',
            fontSize: 42,
            fontWeight: 900,
            letterSpacing: 2,
            boxShadow: '0 10px 26px rgba(0,0,0,0.85)',
            marginBottom: 16,
          }}
        >
          {titleCard.eyebrow || seriesHeader}
        </div>

        <div
          style={{
            fontSize: 98,
            lineHeight: 1.08,
            fontWeight: 900,
            color: '#ffffff',
            WebkitTextStroke: '17px #020617',
            paintOrder: 'stroke fill',
            textShadow: '0 12px 28px rgba(0,0,0,0.95)',
            marginBottom: 6,
          }}
        >
          {titleCard.line1}
        </div>

        <div
          style={{
            fontSize: 114,
            lineHeight: 1.06,
            fontWeight: 900,
            color: line2Color,
            WebkitTextStroke: '19px #020617',
            paintOrder: 'stroke fill',
            textShadow: `0 0 36px ${line2Color}, 0 14px 32px rgba(0,0,0,0.98)`,
            marginBottom: 16,
          }}
        >
          {titleCard.line2}
        </div>

        <div
          style={{
            padding: '12px 36px',
            backgroundColor: 'rgba(15, 23, 42, 0.94)',
            border: `4px solid ${line2Color}`,
            borderRadius: 999,
            color: '#fde047',
            fontSize: 42,
            fontWeight: 900,
            whiteSpace: 'nowrap',
            boxShadow: '0 12px 28px rgba(0,0,0,0.85)',
          }}
        >
          {titleCard.accent}
        </div>
      </div>

      {/* 下部中央：探偵キャラ */}
      <Img
        src={staticFile(coverPose)}
        style={{
          position: 'absolute',
          bottom: scene.pose?.startsWith('cool_') ? 0 : 110,
          right: scene.pose?.startsWith('cool_') ? 20 : 60,
          width: scene.pose?.startsWith('cool_') ? 740 : 640,
          height: scene.pose?.startsWith('cool_') ? 1060 : 920,
          objectFit: 'contain',
          filter: 'drop-shadow(0 22px 36px rgba(0,0,0,0.85))',
        }}
      />
      {(scene.id.includes('watch') || scene.id.startsWith('m01_') || scene.id.startsWith('chibi01_') || scene.id.startsWith('cool01_')) ? (
        <Img
          src={staticFile('images/mystery/broken_watch.png')}
          style={{
            position: 'absolute',
            bottom: 240,
            left: 55,
            width: 340,
            height: 340,
            objectFit: 'contain',
            transform: 'rotate(-10deg)',
            filter: 'drop-shadow(0 16px 32px rgba(250, 204, 21, 0.55))',
          }}
        />
      ) : scene.image && !scene.image.includes('/bg_') ? (
        <div
          style={{
            position: 'absolute',
            bottom: 220,
            left: 44,
            width: 400,
            height: 400,
            borderRadius: 24,
            overflow: 'hidden',
            border: '5px solid #facc15',
            boxShadow: '0 16px 36px rgba(0,0,0,0.85)',
            transform: 'rotate(-4deg)',
          }}
        >
          <Img
            src={staticFile(scene.image)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const ForensicClueBoard: React.FC<{ scene: TimelineScene; accent?: string }> = ({
  scene,
  accent = '#facc15',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const hasPhoto = Boolean(scene.image && !scene.image.includes('/bg_'));
  const points = scene.points || [];

  return (
    <div
      style={{
        position: 'absolute',
        left: 28,
        right: 28,
        top: 285,
        backgroundColor: 'rgba(15, 23, 42, 0.94)',
        border: `5px solid ${accent}`,
        borderRadius: 26,
        padding: '22px 24px 24px',
        boxShadow: '0 22px 50px rgba(0,0,0,0.85)',
        transform: `scale(${pop})`,
        fontFamily: FONT_FAMILY,
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        zIndex: 18,
      }}
    >
      <div
        style={{
          alignSelf: 'flex-start',
          backgroundColor: accent === '#ef4444' ? '#dc2626' : '#0f172a',
          color: accent === '#ef4444' ? '#ffffff' : accent,
          border: `3px solid ${accent}`,
          borderRadius: 14,
          padding: '10px 24px',
          fontSize: 44,
          fontWeight: 900,
          letterSpacing: 1,
        }}
      >
        🔎 {scene.badge || '事件ファイル'}
      </div>

      {hasPhoto && (
        <div
          style={{
            width: '100%',
            height: 310,
            borderRadius: 18,
            overflow: 'hidden',
            border: '3px solid rgba(255,255,255,0.22)',
          }}
        >
          <Img
            src={staticFile(scene.image)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      )}

      {points.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {points.map((pt, idx) => {
            const ptPop = spring({
              frame: frame - 5 - idx * 8,
              fps,
              config: { damping: 14, stiffness: 150 },
            });
            return (
              <div
                key={idx}
                style={{
                  backgroundColor: 'rgba(15, 23, 42, 0.78)',
                  borderLeft: `8px solid ${accent}`,
                  borderRadius: 14,
                  padding: '14px 20px',
                  fontSize: 50,
                  fontWeight: 900,
                  color: '#f8fafc',
                  lineHeight: 1.32,
                  textWrap: 'balance',
                  opacity: interpolate(ptPop, [0, 0.4, 1], [0, 1, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  }),
                  transform: `translateX(${interpolate(ptPop, [0, 1], [-28, 0], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })}px)`,
                }}
              >
                {pt}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const MysterySceneView: React.FC<{ scene: TimelineScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const poseKey = scene.pose || 'explain';
  const poseImg = POSE_MAP[poseKey] || POSE_MAP.explain;
  const stage = scene.stage || 'floorplan';

  const charPop = spring({ frame, fps, config: { damping: 14, stiffness: 160 } });
  const breathe = Math.sin(frame * 0.16) * 8;
  const isCenteredChar = stage === 'countdown' || stage === 'solved';

  const lines = scene.telop.split('\n');
  const hl = scene.highlight || '';
  const hasBoardWithPoints = Boolean(
    !scene.title_card &&
      (stage === 'clue_board' || stage === 'evidence_photo' || stage === 'reveal_board') &&
      (scene.points?.length || 0) > 0
  );

  return (
    <AbsoluteFill style={{ fontFamily: FONT_FAMILY }}>
      {/* 集中線＆キラキラ */}
      {(stage === 'countdown' || stage === 'reveal' || stage === 'reveal_board') && (
        <SpeedLinesOverlay
          color={
            stage === 'reveal' || stage === 'reveal_board'
              ? 'rgba(239, 68, 68, 0.34)'
              : 'rgba(250, 204, 21, 0.32)'
          }
        />
      )}
      {stage === 'solved' && <SparklesOverlay />}

      {/* ステージ別ビジュアル（冒頭フックシーンは特大フック見出しで即引き込む） */}
      {scene.title_card ? (
        <div
          style={{
            position: 'absolute',
            top: 310,
            left: 44,
            right: 44,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
            transform: `scale(${0.9 + 0.1 * charPop})`,
            zIndex: 22,
          }}
        >
          <div
            style={{
              backgroundColor: '#dc2626',
              color: '#ffffff',
              fontSize: 40,
              fontWeight: 900,
              padding: '10px 32px',
              borderRadius: 999,
              border: '3px solid #fef08a',
              boxShadow: '0 10px 26px rgba(0,0,0,0.8)',
            }}
          >
            {scene.title_card.eyebrow}
          </div>
          <div
            style={{
              fontSize: 88,
              fontWeight: 900,
              color: '#ffffff',
              WebkitTextStroke: '17px #020617',
              paintOrder: 'stroke fill',
              textShadow: '0 10px 28px rgba(0,0,0,0.95)',
              textAlign: 'center',
              lineHeight: 1.15,
            }}
          >
            {scene.title_card.line1}
          </div>
          <div
            style={{
              fontSize: 96,
              fontWeight: 900,
              color: '#ff2d20',
              WebkitTextStroke: '19px #020617',
              paintOrder: 'stroke fill',
              textShadow: '0 10px 28px rgba(0,0,0,0.95)',
              borderBottom: '8px solid #ff2d20',
              paddingBottom: 6,
              textAlign: 'center',
              lineHeight: 1.15,
            }}
          >
            {scene.title_card.line2}
          </div>
        </div>
      ) : (
        <>
          {stage === 'floorplan' && <FloorplanCard />}
          {stage === 'suspects' && <SuspectsCard />}
          {stage === 'watch_clue' && <WatchClueCard />}
          {stage === 'clue_board' && <ForensicClueBoard scene={scene} accent="#facc15" />}
          {stage === 'evidence_photo' && <ForensicClueBoard scene={scene} accent="#38bdf8" />}
          {stage === 'reveal_board' && <ForensicClueBoard scene={scene} accent="#ef4444" />}
          {stage === 'countdown' && <CountdownTimerBadge durationFrames={scene.duration_frames} />}
          {stage === 'reveal' && <CulpritRevealStage />}
        </>
      )}

      {/* マンガ風バースト見出し（ボード表示時は右上ハンコ配置で重なりゼロ） */}
      {scene.burst_text && (
        <ComicBurstBanner
          text={scene.burst_text}
          sub={scene.sub_text}
          color={stage === 'reveal' || stage === 'reveal_board' ? '#fde047' : '#facc15'}
          besideDetective={
            stage === 'reveal_board' || stage === 'clue_board' || stage === 'evidence_photo'
          }
        />
      )}

      {/* ちび探偵キャラクター（右側 or 中央寄り） */}
      <Img
        src={staticFile(poseImg)}
        style={{
          position: 'absolute',
          bottom: stage === 'solved' ? 660 : 430,
          right: isCenteredChar ? 240 : 12,
          width: isCenteredChar ? (stage === 'solved' ? 490 : 640) : 500,
          height: isCenteredChar ? (stage === 'solved' ? 580 : 880) : 780,
          objectFit: 'contain',
          transform: `translateY(${breathe}px) scale(${0.92 + 0.08 * charPop})`,
          filter: 'drop-shadow(0 18px 28px rgba(0,0,0,0.75))',
          zIndex: 15,
        }}
      />

      {/* 高評価・チャンネル登録 CTA ボタン（解決・エンディング専用の上部独立スペースで上バッジ・下字幕のどちらとも被らない） */}
      {(stage === 'solved' || scene.visual_type === 'outro_cta') && (
        <div
          style={{
            position: 'absolute',
            left: 36,
            right: 36,
            top: 532,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
            zIndex: 32,
            transform: `scale(${charPop * (1 + Math.sin(frame * 0.2) * 0.03)})`,
          }}
        >
          <div
            style={{
              padding: '18px 38px',
              borderRadius: 999,
              background: 'linear-gradient(90deg, #dc2626 0%, #ef4444 55%, #f59e0b 100%)',
              border: '4px solid #fef08a',
              color: '#ffffff',
              fontSize: 38,
              fontWeight: 900,
              letterSpacing: 1,
              boxShadow: '0 14px 34px rgba(220, 38, 38, 0.55), 0 4px 14px rgba(0,0,0,0.85)',
              textShadow: '0 3px 8px rgba(0,0,0,0.75)',
              whiteSpace: 'nowrap',
            }}
          >
            🔔 チャンネル登録・👍 高評価よろしく！
          </div>
        </div>
      )}

      {/* 音声リズム波形バー（証拠ボード非表示＆シンキングタイム以外のみ表示） */}
      {stage !== 'countdown' && !hasBoardWithPoints && (
        <VoiceWaveBar accent="#facc15" bottom={474} />
      )}

      {/* 下部セーフゾーン・極太フチくっきりテロップ（証拠リスト枠と同時に出さない） */}
      {!hasBoardWithPoints && (
        <div
          style={{
            position: 'absolute',
            left: 24,
            right: 96,
            bottom: 506,
            padding: '8px 10px',
            zIndex: 30,
          }}
        >
          {(() => {
            const vLen = (s: string) =>
              Array.from(s).reduce((acc, ch) => acc + (/[\x20-\x7e]/.test(ch) ? 0.6 : 1), 0);
            const maxLen = Math.max(1, ...lines.map(vLen));
            const autoSize = Math.min(64, Math.max(46, Math.floor(960 / maxLen)));
            const keepSingle = maxLen <= 18;
            return lines.map((line, i) => {
              const parts = hl && line.includes(hl) ? line.split(hl) : [line];
              return (
                <div
                  key={i}
                  style={{
                    fontSize: autoSize,
                    fontWeight: 900,
                    color: '#ffffff',
                    lineHeight: 1.32,
                    textAlign: 'center',
                    whiteSpace: keepSingle ? 'nowrap' : 'normal',
                    textWrap: 'balance',
                    WebkitTextStroke: '13px #020617',
                    paintOrder: 'stroke fill',
                    textShadow: '0 6px 18px rgba(0,0,0,0.95)',
                  }}
                >
                  {parts.length === 1 ? (
                    line
                  ) : (
                    <>
                      {parts[0]}
                      <span
                        style={{
                          color: '#fde047',
                          fontSize: autoSize + 5,
                          borderBottom: '6px solid #ff2d20',
                          paddingBottom: 2,
                        }}
                      >
                        {hl}
                      </span>
                      {parts.slice(1).join(hl)}
                    </>
                  )}
                </div>
              );
            });
          })()}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const MysteryChibiVideo: React.FC<Props> = ({ timeline }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const isCoverActive = frame < COVER_FRAMES;
  const firstScene = timeline.scenes[0];

  const bgZoom = interpolate(frame, [0, Math.max(1, durationInFrames)], [1, 1.07], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const seriesHeader = timeline.meta.series_header || '【1分ミステリー】';
  const epSubtitle = timeline.meta.episode_subtitle || '密室から消えた犯人は誰？';

  return (
    <AbsoluteFill style={{ backgroundColor: '#120a07', fontFamily: FONT_FAMILY, overflow: 'hidden' }}>
      {/* BGM */}
      <Audio src={staticFile('audio/bgm_mystery.mp3')} volume={0.12} loop />

      {/* 各話専用の事件現場背景（video 指定時は 8秒ループ再生） */}
      {firstScene?.video ? (
        <Loop durationInFrames={Math.max(1, Math.round(fps * 8))}>
          <OffthreadVideo
            src={staticFile(firstScene.video)}
            muted
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${bgZoom})`,
              filter: 'brightness(0.76) contrast(1.08)',
            }}
          />
        </Loop>
      ) : (
        <Img
          src={staticFile(firstScene?.image || 'images/mystery/bg_office.jpg')}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${bgZoom})`,
            filter: 'brightness(0.76) contrast(1.08)',
          }}
        />
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(15,10,8,0.72) 0%, rgba(15,10,8,0.12) 26%, rgba(15,10,8,0.22) 72%, rgba(15,10,8,0.88) 100%)',
        }}
      />

      {/* 動くサーチライト＆浮遊するミステリー粒子 */}
      {!isCoverActive && <AmbientMotionOverlay theme="mystery" />}

      {/* 左上の常設シリーズヘッダー */}
      {!isCoverActive && (
        <div
          style={{
            position: 'absolute',
            top: 114,
            left: 34,
            zIndex: 28,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div
            style={{
              fontSize: 46,
              fontWeight: 900,
              color: '#facc15',
              WebkitTextStroke: '9px #020617',
              paintOrder: 'stroke fill',
              textShadow: '0 4px 14px rgba(0,0,0,0.9)',
            }}
          >
            {seriesHeader}
          </div>
          <div
            style={{
              fontSize: 50,
              fontWeight: 900,
              color: '#ffffff',
              WebkitTextStroke: '9px #020617',
              paintOrder: 'stroke fill',
              textShadow: '0 4px 14px rgba(0,0,0,0.9)',
            }}
          >
            {epSubtitle}
          </div>
        </div>
      )}

      {/* 各シーン */}
      {timeline.scenes.map((scene, idx) => {
        const seFile =
          scene.stage === 'reveal' || scene.stage === 'reveal_board' || scene.stage === 'solved'
            ? 'audio/se_chime.wav'
            : scene.stage === 'countdown'
              ? 'audio/se_tick_5s.wav'
              : idx === 0
                ? 'audio/se_impact.wav'
                : 'audio/se_whoosh.wav';
        const seVol = scene.stage === 'countdown' ? 0.62 : 0.32;
        return (
          <Sequence
            key={scene.id}
            from={scene.start_frame}
            durationInFrames={scene.duration_frames}
          >
            <MysterySceneView scene={scene} />
            {scene.source_tag && (() => {
              const label = scene.top_label || scene.badge || '再現';
              const isReal = label.includes('実写') || label.includes('本物');
              return (
                <div
                  style={{
                    position: 'absolute',
                    top: 244,
                    left: 34,
                    zIndex: 35,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 14px',
                    borderRadius: 999,
                    backgroundColor: 'rgba(4, 9, 20, 0.76)',
                    border: isReal
                      ? '1.5px solid rgba(52, 211, 153, 0.7)'
                      : '1.5px solid rgba(250, 204, 21, 0.6)',
                  }}
                >
                  <span
                    style={{
                      color: isReal ? '#6ee7b7' : '#fde047',
                      fontSize: 20,
                      fontWeight: 900,
                    }}
                  >
                    [{label}]
                  </span>
                  <span
                    style={{
                      color: 'rgba(226, 232, 240, 0.92)',
                      fontSize: 18,
                      fontWeight: 600,
                    }}
                  >
                    {scene.source_tag}
                  </span>
                </div>
              );
            })()}
            <Audio src={staticFile(scene.audio_file)} volume={1.0} />
            <Audio src={staticFile(seFile)} volume={seVol} />
          </Sequence>
        );
      })}

      {/* 冒頭 1.5秒のサムネイルカバー */}
      {isCoverActive && firstScene && (
        <MysteryThumbnailCover scene={firstScene} seriesHeader={seriesHeader} />
      )}

      {/* クレジット表記 */}
      {!isCoverActive && (
        <div
          style={{
            position: 'absolute',
            bottom: 454,
            left: 44,
            color: 'rgba(226, 232, 240, 0.82)',
            fontSize: 20,
            fontWeight: 700,
            zIndex: 30,
          }}
        >
          ※フィクションの推理クイズです
        </div>
      )}
    </AbsoluteFill>
  );
};
