import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { AhaQuizShorts } from './AhaQuizShorts';
import { ImmersiveSpaceShorts } from './ImmersiveSpaceShorts';
import { MysteryChibiVideo } from './MysteryChibiVideo';
import { NazotoreShorts } from './NazotoreShorts';
import { SceneVisual } from './SceneVisual';
import type { TimelineData, TimelineScene } from './types';

interface Props {
  timeline: TimelineData;
}

const FONT_FAMILY =
  '"Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';

const COVER_FRAMES = 3; // 冒頭 0.1秒（3フレーム）のみサムネ表紙を配置（スワイプ離脱を防ぎつつYouTubeフレーム選択で一発指定可能）

const ThumbnailCover: React.FC<{
  scene: TimelineScene;
  compareImage?: string;
  leftLabel?: string;
  rightLabel?: string;
}> = ({
  scene,
  compareImage,
  leftLabel = '新品（柔軟）',
  rightLabel = '経年劣化（硬化）',
}) => {
  const frame = useCurrentFrame();
  const titleCard = scene.title_card;
  if (!titleCard) return null;

  const zoom = interpolate(frame, [0, Math.max(1, COVER_FRAMES)], [1, 1.035], {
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

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#04070f',
        fontFamily: FONT_FAMILY,
        overflow: 'hidden',
        opacity: fadeOut,
      }}
    >
      {/* 背景実写写真（明るめ・鮮やかで文字が立体的に浮き出るバランス） */}
      <Img
        src={staticFile(scene.image)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${zoom})`,
          filter: 'brightness(0.62) contrast(1.18) saturate(1.18)',
        }}
      />

      {/* 軽めのシネマビネット（写真を活かしつつ文字を目立たせる） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(4,7,15,0.62) 0%, rgba(4,7,15,0.16) 42%, rgba(4,7,15,0.45) 72%, rgba(4,7,15,0.92) 100%)',
        }}
      />

      {/* テレビ番組・リール風 三重フチ飛び出しタイトルブロック */}
      {(() => {
        const vLen = (s: string) =>
          Array.from(s).reduce((acc, ch) => acc + (/[\x20-\x7e]/.test(ch) ? 0.62 : 1), 0);
        const f1 = Math.min(116, Math.max(66, Math.floor(880 / Math.max(1, vLen(titleCard.line1)))));
        const f2 = Math.min(122, Math.max(68, Math.floor(890 / Math.max(1, vLen(titleCard.line2)))));
        const f3 = Math.min(76, Math.max(46, Math.floor(840 / Math.max(1, vLen(titleCard.accent)))));

        const StickerLine: React.FC<{
          text: string;
          fontSize: number;
          fillStyle: React.CSSProperties;
          outerColor?: string;
        }> = ({ text, fontSize, fillStyle, outerColor = '#ec4899' }) => {
          const sPink = Math.round(fontSize * 0.34);
          const sWhite = Math.round(fontSize * 0.22);
          const sBlack = Math.round(fontSize * 0.11);
          const baseLayer: React.CSSProperties = {
            fontSize,
            lineHeight: 1.06,
            fontWeight: 900,
            whiteSpace: 'nowrap',
            letterSpacing: -1,
            fontFamily: FONT_FAMILY,
          };
          return (
            <div style={{ position: 'relative', display: 'inline-block' }}>
              {/* 層1：最外周ピンク発光ステッカー縁 */}
              <div
                style={{
                  ...baseLayer,
                  color: outerColor,
                  WebkitTextStroke: `${sPink}px ${outerColor}`,
                  paintOrder: 'stroke fill',
                  filter: `drop-shadow(0 12px 24px rgba(0,0,0,0.88)) drop-shadow(0 0 18px ${outerColor})`,
                }}
              >
                {text}
              </div>
              {/* 層2：くっきり白ステッカー縁 */}
              <div
                style={{
                  ...baseLayer,
                  position: 'absolute',
                  inset: 0,
                  color: '#ffffff',
                  WebkitTextStroke: `${sWhite}px #ffffff`,
                  paintOrder: 'stroke fill',
                }}
              >
                {text}
              </div>
              {/* 層3：極太ジェットブラック縁 */}
              <div
                style={{
                  ...baseLayer,
                  position: 'absolute',
                  inset: 0,
                  color: '#090d16',
                  WebkitTextStroke: `${sBlack}px #090d16`,
                  paintOrder: 'stroke fill',
                }}
              >
                {text}
              </div>
              {/* 層4：前面カラー／グラデーション文字本体 */}
              <div
                style={{
                  ...baseLayer,
                  position: 'absolute',
                  inset: 0,
                  ...fillStyle,
                }}
              >
                {text}
              </div>
            </div>
          );
        };

        return (
          <div
            style={{
              position: 'absolute',
              top: compareImage ? 440 : 640,
              left: 24,
              right: 24,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              transform: 'rotate(-5.5deg) skewX(-7deg)',
              zIndex: 20,
            }}
          >
            {/* 背面の黄色スピード筆スラッシュ（SVG） */}
            <svg
              width="1020"
              height="430"
              viewBox="0 0 1020 430"
              style={{
                position: 'absolute',
                top: -22,
                left: 6,
                pointerEvents: 'none',
                overflow: 'visible',
              }}
            >
              <polygon points="35,95 985,35 955,118 15,155" fill="#facc15" opacity="0.92" />
              <polygon points="10,215 1005,150 980,248 25,295" fill="#ec4899" opacity="0.78" />
              <polygon points="75,325 945,270 915,345 55,382" fill="#fde047" opacity="0.92" />
              {/* 左上の飛び出し漫画アクセント3本 */}
              <polygon points="10,50 72,72 56,92" fill="#ffffff" stroke="#ec4899" strokeWidth="7" />
              <polygon points="35,12 88,52 68,66" fill="#ffffff" stroke="#ec4899" strokeWidth="7" />
              <polygon points="-8,96 58,100 50,122" fill="#ffffff" stroke="#ec4899" strokeWidth="7" />
              {/* 右下の飛び出し漫画アクセント3本 */}
              <polygon points="995,285 935,272 945,250" fill="#ffffff" stroke="#ec4899" strokeWidth="7" />
              <polygon points="985,335 928,302 942,284" fill="#ffffff" stroke="#ec4899" strokeWidth="7" />
              <polygon points="948,370 912,322 932,310" fill="#fde047" stroke="#ec4899" strokeWidth="7" />
            </svg>

            {/* 1段目：ビビッドイエロー */}
            <div style={{ marginBottom: 4 }}>
              <StickerLine
                text={titleCard.line1}
                fontSize={f1}
                fillStyle={{ color: '#fde047' }}
                outerColor="#ec4899"
              />
            </div>

            {/* 2段目：イエロー→オレンジ→ホットピンクの縦グラデーション */}
            <div style={{ marginBottom: 10 }}>
              <StickerLine
                text={titleCard.line2}
                fontSize={f2}
                fillStyle={{
                  background: 'linear-gradient(180deg, #fef08a 0%, #fb923c 48%, #f43f5e 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
                outerColor="#ec4899"
              />
            </div>

            {/* 3段目：くっきりホワイト */}
            <div>
              <StickerLine
                text={titleCard.accent}
                fontSize={f3}
                fillStyle={{ color: '#ffffff' }}
                outerColor="#ec4899"
              />
            </div>
          </div>
        );
      })()}

      {/* 下部：3D断面インセット＋Meritorわんちゃんキャラ */}
      <div
        style={{
          position: 'absolute',
          bottom: 220,
          left: 44,
          right: 44,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 20,
        }}
      >
        {compareImage && (
          <div
            style={{
              width: 820,
              height: 440,
              borderRadius: 28,
              overflow: 'hidden',
              border: '5px solid #a3e635',
              boxShadow: '0 0 32px rgba(163, 230, 53, 0.35), 0 22px 60px rgba(0, 0, 0, 0.9)',
              position: 'relative',
            }}
          >
            <Img
              src={staticFile(compareImage)}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: 16,
                left: 18,
                padding: '8px 22px',
                borderRadius: 12,
                backgroundColor: 'rgba(8, 145, 178, 0.95)',
                color: '#ffffff',
                fontSize: 38,
                fontWeight: 900,
              }}
            >
              {leftLabel}
            </div>
            <div
              style={{
                position: 'absolute',
                bottom: 16,
                right: 18,
                padding: '8px 22px',
                borderRadius: 12,
                backgroundColor: 'rgba(225, 29, 72, 0.95)',
                color: '#ffffff',
                fontSize: 30,
                fontWeight: 900,
              }}
            >
              {rightLabel}
            </div>
          </div>
        )}

        {/* Meritor わんちゃんマスコットバッジ */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: '10px 28px 10px 14px',
            borderRadius: 999,
            backgroundColor: 'rgba(5, 8, 18, 0.92)',
            border: '3px solid #a3e635',
            boxShadow: '0 0 20px rgba(163, 230, 53, 0.45)',
          }}
        >
          <Img
            src={staticFile('images/meritor_dog_icon.jpg')}
            style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover' }}
          />
          <span style={{ color: '#ffffff', fontSize: 34, fontWeight: 900, letterSpacing: 1.5 }}>
            Meritor｜1分構造解説
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const AiLabThumbnailCover: React.FC<{
  scene: TimelineScene;
  videoTitle: string;
}> = ({ scene, videoTitle }) => {
  const frame = useCurrentFrame();
  const titleCard = scene.title_card;
  if (!titleCard) return null;

  const zoom = interpolate(frame, [0, Math.max(1, COVER_FRAMES)], [1, 1.045], {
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

  // 動画テーマに応じて大きなAIキーワードバッジを自動判定（Museなら大きく「MUSE」表示！）
  const combined = `${videoTitle} ${titleCard.line1} ${titleCard.line2} ${titleCard.eyebrow}`.toLowerCase();
  const heroKeyword = combined.includes('muse')
    ? 'MUSE'
    : combined.includes('chatgpt') || combined.includes('openai')
      ? 'ChatGPT'
      : combined.includes('gemini')
        ? 'Gemini'
        : combined.includes('claude')
          ? 'Claude'
          : 'AI NEWS';

  const vLen = (s: string) =>
    Array.from(s).reduce((acc, ch) => acc + (/[\x20-\x7e]/.test(ch) ? 0.62 : 1), 0);
  const f1 = Math.min(96, Math.max(58, Math.floor(860 / Math.max(1, vLen(titleCard.line1)))));
  const f2 = Math.min(108, Math.max(62, Math.floor(880 / Math.max(1, vLen(titleCard.line2)))));
  const f3 = Math.min(54, Math.max(36, Math.floor(820 / Math.max(1, vLen(titleCard.accent)))));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#030712',
        fontFamily: FONT_FAMILY,
        overflow: 'hidden',
        opacity: fadeOut,
      }}
    >
      {/* 近未来サイバー背景 */}
      <Img
        src={staticFile(scene.image)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(${zoom})`,
          filter: 'brightness(0.75) contrast(1.22) saturate(1.28)',
        }}
      />

      {/* サイバーネオン・グラデーションオーバーレイ */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 34%, rgba(34,211,238,0.22) 0%, rgba(168,85,247,0.16) 40%, rgba(3,7,18,0.92) 86%)',
        }}
      />

      {/* サイバーHUD四隅フレーム装飾 */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <path d="M 70 290 L 70 220 L 140 220" fill="none" stroke="#22d3ee" strokeWidth="6" opacity="0.85" />
        <path d="M 1010 290 L 1010 220 L 940 220" fill="none" stroke="#a855f7" strokeWidth="6" opacity="0.85" />
        <path d="M 70 1560 L 70 1630 L 140 1630" fill="none" stroke="#a855f7" strokeWidth="6" opacity="0.85" />
        <path d="M 1010 1560 L 1010 1630 L 940 1630" fill="none" stroke="#22d3ee" strokeWidth="6" opacity="0.85" />
      </svg>

      {/* メイン中央ブロック（AIニュース・テック系デザイン） */}
      <div
        style={{
          position: 'absolute',
          top: 300,
          left: 48,
          right: 48,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 24,
        }}
      >
        {/* 上部：速報ピル */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            padding: '12px 34px',
            borderRadius: 999,
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            border: '3px solid #22d3ee',
            boxShadow: '0 0 28px rgba(34, 211, 238, 0.55)',
            color: '#67e8f9',
            fontSize: 38,
            fontWeight: 900,
            letterSpacing: 2,
          }}
        >
          {titleCard.eyebrow || '⚡ 最新AI速報'}
        </div>

        {/* 特大ネオンロゴバッジ（例：MUSE） */}
        <div
          style={{
            position: 'relative',
            padding: '18px 64px',
            borderRadius: 30,
            background: 'linear-gradient(135deg, rgba(15,23,42,0.95) 0%, rgba(30,27,75,0.95) 100%)',
            border: '4px solid #38bdf8',
            boxShadow:
              '0 0 46px rgba(34, 211, 238, 0.65), inset 0 0 28px rgba(168, 85, 247, 0.35)',
          }}
        >
          <div
            style={{
              fontSize: 132,
              lineHeight: 1.0,
              fontWeight: 900,
              letterSpacing: 10,
              background: 'linear-gradient(90deg, #ffffff 0%, #38bdf8 48%, #c084fc 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 0 26px rgba(56, 189, 248, 0.85))',
            }}
          >
            {heroKeyword}
          </div>
          {heroKeyword === 'MUSE' && (
            <div
              style={{
                marginTop: 6,
                color: '#cbd5e1',
                fontSize: 28,
                fontWeight: 800,
                letterSpacing: 4,
              }}
            >
              META PERSONAL AI AGENT
            </div>
          )}
        </div>

        {/* 1段目：くっきりホワイト */}
        <div
          style={{
            fontSize: f1,
            lineHeight: 1.12,
            fontWeight: 900,
            color: '#ffffff',
            WebkitTextStroke: '10px #020617',
            paintOrder: 'stroke fill',
            textShadow: '0 10px 26px rgba(0,0,0,0.95)',
            marginTop: 8,
          }}
        >
          {titleCard.line1}
        </div>

        {/* 2段目：エレクトリックシアン発光 */}
        <div
          style={{
            fontSize: f2,
            lineHeight: 1.1,
            fontWeight: 900,
            color: '#22d3ee',
            WebkitTextStroke: '12px #020617',
            paintOrder: 'stroke fill',
            textShadow: '0 0 34px rgba(34, 211, 238, 0.9), 0 12px 30px rgba(0,0,0,0.98)',
          }}
        >
          {titleCard.line2}
        </div>

        {/* 3段目：ネオングラデーション・アクセントピル */}
        <div
          style={{
            marginTop: 10,
            padding: '18px 46px',
            borderRadius: 999,
            background: 'linear-gradient(90deg, #06b6d4 0%, #6366f1 52%, #a855f7 100%)',
            border: '3px solid rgba(255,255,255,0.65)',
            boxShadow: '0 0 36px rgba(99, 102, 241, 0.7), 0 14px 32px rgba(0,0,0,0.85)',
            color: '#ffffff',
            fontSize: f3,
            fontWeight: 900,
            letterSpacing: 1.5,
          }}
        >
          {titleCard.accent}
        </div>
      </div>

      {/* 下部：1分AI速報ラボ 専用アイコン＆バッジ */}
      <div
        style={{
          position: 'absolute',
          bottom: 240,
          left: 44,
          right: 44,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '12px 32px 12px 16px',
            borderRadius: 999,
            backgroundColor: 'rgba(10, 15, 32, 0.94)',
            border: '3px solid #22d3ee',
            boxShadow: '0 0 28px rgba(34, 211, 238, 0.5)',
          }}
        >
          <Img
            src={staticFile('images/ai_lab_icon.jpg')}
            style={{ width: 68, height: 68, borderRadius: '50%', objectFit: 'cover' }}
          />
          <span style={{ color: '#ffffff', fontSize: 34, fontWeight: 900, letterSpacing: 1.5 }}>
            1分AI速報ラボ｜最新AIニュース
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const SpaceThumbnailCover: React.FC<{
  scene: TimelineScene;
}> = ({ scene }) => {
  const frame = useCurrentFrame();
  const titleCard = scene.title_card;
  if (!titleCard) return null;

  const zoom = interpolate(frame, [0, Math.max(1, COVER_FRAMES)], [1, 1.05], {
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
  const orbitDeg = frame * 1.4;

  const vLen = (s: string) =>
    Array.from(s).reduce((acc, ch) => acc + (/[\x20-\x7e]/.test(ch) ? 0.62 : 1), 0);
  const f1 = Math.min(92, Math.max(56, Math.floor(860 / Math.max(1, vLen(titleCard.line1)))));
  const f2 = Math.min(104, Math.max(60, Math.floor(880 / Math.max(1, vLen(titleCard.line2)))));
  const f3 = Math.min(50, Math.max(34, Math.floor(820 / Math.max(1, vLen(titleCard.accent)))));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#02040f',
        fontFamily: FONT_FAMILY,
        overflow: 'hidden',
        opacity: fadeOut,
      }}
    >
      {scene.video ? (
        <OffthreadVideo
          src={staticFile(scene.video)}
          muted
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${zoom})`,
            filter: 'brightness(0.82) contrast(1.18) saturate(1.22)',
          }}
        />
      ) : (
        <Img
          src={staticFile(scene.image)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${zoom})`,
            filter: 'brightness(0.82) contrast(1.18) saturate(1.22)',
          }}
        />
      )}

      {scene.foreground_image && (
        <div
          style={{
            position: 'absolute',
            top: 930,
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <Img
            src={staticFile(scene.foreground_image)}
            style={{
              width: '84%',
              maxHeight: 520,
              objectFit: 'contain',
              transform: `scale(${zoom * 1.04})`,
              filter: 'drop-shadow(0 24px 48px rgba(0, 0, 0, 0.9))',
            }}
          />
        </div>
      )}

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 42%, rgba(139,92,246,0.22) 0%, rgba(14,165,233,0.14) 38%, rgba(2,4,15,0.88) 88%)',
        }}
      />

      {/* 回転する天体軌道リング装飾 */}
      <svg
        width="1080"
        height="1920"
        viewBox="0 0 1080 1920"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <g transform={`rotate(${orbitDeg} 540 840)`}>
          <ellipse
            cx="540"
            cy="840"
            rx="460"
            ry="190"
            fill="none"
            stroke="#67e8f9"
            strokeWidth="2.5"
            strokeDasharray="16 14"
            opacity="0.45"
          />
          <circle cx="1000" cy="840" r="9" fill="#67e8f9" opacity="0.9" />
        </g>
        <g transform={`rotate(${-orbitDeg * 0.7 - 28} 540 840)`}>
          <ellipse
            cx="540"
            cy="840"
            rx="420"
            ry="160"
            fill="none"
            stroke="#c084fc"
            strokeWidth="2"
            opacity="0.38"
          />
          <circle cx="120" cy="840" r="8" fill="#c084fc" opacity="0.9" />
        </g>
      </svg>

      {/* 中央宇宙タイトルブロック */}
      <div
        style={{
          position: 'absolute',
          top: 340,
          left: 48,
          right: 48,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 24,
        }}
      >
        <div
          style={{
            padding: '10px 30px',
            borderRadius: 999,
            backgroundColor: 'rgba(139, 92, 246, 0.25)',
            border: '2px solid #c084fc',
            color: '#e9d5ff',
            fontSize: 32,
            fontWeight: 900,
            letterSpacing: 3,
          }}
        >
          {titleCard.eyebrow}
        </div>

        <div
          style={{
            fontSize: f1,
            lineHeight: 1.15,
            fontWeight: 900,
            color: '#ffffff',
            WebkitTextStroke: '11px #020617',
            paintOrder: 'stroke fill',
            textShadow: '0 8px 28px rgba(0,0,0,0.95)',
          }}
        >
          {titleCard.line1}
        </div>

        <div
          style={{
            fontSize: f2,
            lineHeight: 1.1,
            fontWeight: 900,
            color: '#67e8f9',
            WebkitTextStroke: '13px #020617',
            paintOrder: 'stroke fill',
            textShadow: '0 0 36px rgba(103, 232, 249, 0.85), 0 12px 30px rgba(0,0,0,0.98)',
          }}
        >
          {titleCard.line2}
        </div>

        <div
          style={{
            marginTop: 10,
            padding: '16px 42px',
            borderRadius: 18,
            background: 'linear-gradient(90deg, #4f46e5 0%, #9333ea 55%, #06b6d4 100%)',
            border: '2.5px solid rgba(255,255,255,0.65)',
            boxShadow: '0 0 34px rgba(147, 51, 234, 0.65), 0 14px 32px rgba(0,0,0,0.85)',
            color: '#ffffff',
            fontSize: f3,
            fontWeight: 900,
            letterSpacing: 1.5,
          }}
        >
          {titleCard.accent}
        </div>
      </div>

      {/* 下部：宇宙・科学ラボ 専用アイコンバッジ */}
      <div
        style={{
          position: 'absolute',
          bottom: 240,
          left: 44,
          right: 44,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '12px 32px 12px 16px',
            borderRadius: 999,
            backgroundColor: 'rgba(10, 15, 32, 0.92)',
            border: '3px solid #a855f7',
            boxShadow: '0 0 28px rgba(168, 85, 247, 0.5)',
          }}
        >
          <Img
            src={staticFile('images/space/space_lab_icon.jpg')}
            style={{ width: 68, height: 68, borderRadius: '50%', objectFit: 'cover' }}
          />
          <span style={{ color: '#ffffff', fontSize: 32, fontWeight: 900, letterSpacing: 1.5 }}>
            宇宙・科学ラボ｜宇宙の謎をわかりやすく
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const AiTopTitleBanner: React.FC<{ line1: string; line2: string }> = ({ line1, line2 }) => {
  const vLen = (s: string) =>
    Array.from(s).reduce((acc, ch) => acc + (/[\x20-\x7e]/.test(ch) ? 0.58 : 1), 0);
  const f1 = Math.min(82, Math.max(54, Math.floor(880 / Math.max(1, vLen(line1)))));
  const f2 = Math.min(90, Math.max(58, Math.floor(900 / Math.max(1, vLen(line2)))));

  const keywordExactRe = /^(AI|ChatGPT|Gemini|Claude|Muse|Nano Banana 3|Flow|Excel|PDF)$/;
  const line1Parts = line1.split(/(AI|ChatGPT|Gemini|Claude|Muse|Nano Banana 3|Flow|Excel|PDF)/g);

  return (
    <div
      style={{
        position: 'absolute',
        top: 138,
        left: 36,
        right: 36,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        zIndex: 55,
        pointerEvents: 'none',
      }}
    >
      {/* 1行目：極太ホワイト＋AIキーワードのみシアン水色強調 */}
      <div
        style={{
          fontFamily: FONT_FAMILY,
          fontSize: f1,
          fontWeight: 900,
          lineHeight: 1.12,
          letterSpacing: -1,
          color: '#ffffff',
          WebkitTextStroke: '18px #090d16',
          paintOrder: 'stroke fill',
          textShadow: '0 8px 22px rgba(0, 0, 0, 0.92)',
          whiteSpace: 'nowrap',
        }}
      >
        {line1Parts.map((part, i) =>
          keywordExactRe.test(part) ? (
            <span key={i} style={{ color: '#38bdf8' }}>
              {part}
            </span>
          ) : (
            <React.Fragment key={i}>{part}</React.Fragment>
          )
        )}
      </div>

      {/* 2行目：黄色→オレンジの縦グラデーション＋極太黒フチ */}
      <div style={{ position: 'relative', display: 'inline-block', marginTop: 4 }}>
        <div
          style={{
            fontFamily: FONT_FAMILY,
            fontSize: f2,
            fontWeight: 900,
            lineHeight: 1.12,
            letterSpacing: -1,
            color: '#090d16',
            WebkitTextStroke: '20px #090d16',
            paintOrder: 'stroke fill',
            textShadow: '0 10px 26px rgba(0, 0, 0, 0.95)',
            whiteSpace: 'nowrap',
          }}
        >
          {line2}
        </div>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            fontFamily: FONT_FAMILY,
            fontSize: f2,
            fontWeight: 900,
            lineHeight: 1.12,
            letterSpacing: -1,
            background: 'linear-gradient(180deg, #fef08a 0%, #facc15 48%, #f97316 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            whiteSpace: 'nowrap',
          }}
        >
          {line2}
        </div>
      </div>

      {/* 下部の赤いアクセントライン */}
      <div
        style={{
          marginTop: 10,
          width: '72%',
          height: 6,
          borderRadius: 999,
          background:
            'linear-gradient(90deg, rgba(239,68,68,0) 0%, #ef4444 25%, #dc2626 50%, #ef4444 75%, rgba(239,68,68,0) 100%)',
          boxShadow: '0 2px 12px rgba(239, 68, 68, 0.75)',
        }}
      />
    </div>
  );
};

const TelopOverlay: React.FC<{
  scene: TimelineScene;
  viralMode?: boolean;
  hideTopBadge?: boolean;
}> = ({
  scene,
  viralMode = false,
  hideTopBadge = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 160 },
  });

  const lines = scene.telop.split('\n');
  const highlight = scene.highlight || '';
  const line2Delay = Math.max(12, Math.floor(scene.duration_frames * 0.34));

  if (viralMode) {
    const isHookRed = scene.telop_style === 'hook_red';
    const isImpactYellow = scene.telop_style === 'impact_yellow';
    const vLen = (s: string) =>
      Array.from(s).reduce((acc, ch) => acc + (/[\x20-\x7e]/.test(ch) ? 0.58 : 1), 0);
    const maxLen = Math.max(1, ...lines.map(vLen));
    const fontSize = isHookRed
      ? Math.min(104, Math.max(72, Math.floor(860 / maxLen)))
      : Math.min(68, Math.max(46, Math.floor(860 / maxLen)));

    return (
      <div
        style={{
          position: 'absolute',
          top: isHookRed ? 1020 : 1035,
          left: 48,
          right: 120,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 10,
          transform: `scale(${interpolate(pop, [0, 1], [1.14, 1])})`,
          opacity: interpolate(pop, [0, 1], [0, 1]),
          zIndex: 45,
          pointerEvents: 'none',
        }}
      >
        {lines.map((line, idx) => {
          const parts = highlight && line.includes(highlight) ? line.split(highlight) : [line];
          return (
            <div
              key={idx}
              style={{
                fontFamily: FONT_FAMILY,
                fontSize,
                fontWeight: 900,
                lineHeight: 1.25,
                textAlign: 'center',
                color: isHookRed ? '#ff2d20' : isImpactYellow ? '#fde047' : '#ffffff',
                WebkitTextStroke: isHookRed ? '18px #020617' : '15px #020617',
                paintOrder: 'stroke fill',
                textShadow: '0 8px 24px rgba(0, 0, 0, 0.95)',
                borderBottom: isHookRed ? '7px solid #ff2d20' : 'none',
                paddingBottom: isHookRed ? 6 : 0,
                whiteSpace: maxLen <= 16 ? 'nowrap' : 'normal',
              }}
            >
              {parts.length === 1 ? (
                line
              ) : (
                <>
                  {parts[0]}
                  <span
                    style={{
                      color: '#ff2d20',
                      borderBottom: '6px solid #ff2d20',
                      paddingBottom: 2,
                    }}
                  >
                    {highlight}
                  </span>
                  {parts.slice(1).join(highlight)}
                </>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <>
      {/* 上部セクションバッジ（YouTube上部UIを避けて配置） */}
      {!hideTopBadge && scene.badge && (
        <div
          style={{
            position: 'absolute',
            top: 135,
            left: 52,
            padding: '14px 30px',
            borderRadius: 14,
            backgroundColor: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(56, 189, 248, 0.75)',
            color: '#38bdf8',
            fontSize: 30,
            fontWeight: 900,
            letterSpacing: 1.5,
            fontFamily: FONT_FAMILY,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.45)',
            zIndex: 40,
          }}
        >
          {scene.badge}
        </div>
      )}

      {/* 下部テロップ（YouTube Shorts 下部UI・右側ボタンを完全に避けるセーフゾーン） */}
      <div
        style={{
          position: 'absolute',
          bottom: 525,
          left: 36,
          right: 165,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `scale(${interpolate(pop, [0, 1], [1.22, 1])})`,
          opacity: interpolate(pop, [0, 1], [0, 1]),
          zIndex: 40,
        }}
      >
        <div
          style={{
            width: '100%',
            padding: '22px 22px',
            borderRadius: 22,
            backgroundColor: 'rgba(6, 13, 26, 0.92)',
            border: '3px solid rgba(251, 191, 36, 0.55)',
            boxShadow: '0 14px 40px rgba(0, 0, 0, 0.78)',
            textAlign: 'center',
            fontFamily: FONT_FAMILY,
            boxSizing: 'border-box',
          }}
        >
          {(() => {
            const visualLen = (s: string) =>
              Array.from(s).reduce((acc, ch) => acc + (/[\x20-\x7e]/.test(ch) ? 0.6 : 1), 0);
            const maxLen = Math.max(1, ...lines.map(visualLen));
            const autoFontSize = Math.min(58, Math.max(32, Math.floor(860 / maxLen)));
            const keepSingleLine = maxLen <= 25;
            return lines.map((line, idx) => {
              const linePop =
                idx === 0
                  ? 1
                  : spring({
                      frame: Math.max(0, frame - line2Delay),
                      fps,
                      config: { damping: 10, stiffness: 260 },
                    });
              return (
                <div
                  key={idx}
                  style={{
                    fontSize: autoFontSize,
                    lineHeight: 1.36,
                    fontWeight: 900,
                    color: '#ffffff',
                    whiteSpace: keepSingleLine ? 'nowrap' : 'normal',
                    textWrap: 'balance',
                    WebkitTextStroke: '3px #020617',
                    paintOrder: 'stroke fill',
                    textShadow: '0 4px 14px rgba(0, 0, 0, 0.98)',
                    opacity: idx === 0 ? 1 : interpolate(linePop, [0, 1], [0.18, 1]),
                    transform:
                      idx === 0
                        ? 'none'
                        : `scale(${interpolate(linePop, [0, 1], [1.26, 1])})`,
                  }}
                >
                  {highlight && line.includes(highlight)
                    ? line.split(highlight).map((part, pIdx, arr) => (
                        <React.Fragment key={pIdx}>
                          {part}
                          {pIdx < arr.length - 1 && (
                            <span style={{ color: '#fde047' }}>{highlight}</span>
                          )}
                        </React.Fragment>
                      ))
                    : line}
                </div>
              );
            });
          })()}
        </div>
      </div>
    </>
  );
};

export const ShortsVideo: React.FC<Props> = ({ timeline }) => {
  const frame = useCurrentFrame();
  if (timeline.meta.template === 'nazotore') {
    return <NazotoreShorts timeline={timeline} />;
  }
  if (timeline.meta.template === 'aha_quiz') {
    return <AhaQuizShorts timeline={timeline} />;
  }
  if (timeline.meta.template === 'immersive_space') {
    return <ImmersiveSpaceShorts timeline={timeline} />;
  }
  if (timeline.meta.template === 'mystery_chibi') {
    return <MysteryChibiVideo timeline={timeline} />;
  }
  const totalFrames = Math.max(1, timeline.meta.total_frames);
  const firstScene = timeline.scenes[0];
  const hasCover = Boolean(firstScene?.title_card);
  const isCoverActive = hasCover && frame < COVER_FRAMES;
  const compareScene = timeline.scenes.find(
    (s) => s.visual_type === 'cross_section_new'
  );
  const isWiperEpisode = timeline.scenes.some(
    (s) => s.visual_type === 'wiper_comparison'
  );
  const wiperCompareScene = isWiperEpisode
    ? timeline.scenes.find((s) => s.image.includes('wiper_cross_section'))
    : undefined;
  const evCompareScene = timeline.scenes.find((s) =>
    s.image.includes('ev_tire_wear_cutaway')
  );
  const headlightFilmScene = timeline.scenes.find((s) =>
    s.image.includes('headlight_snow_film_compare')
  );

  const coverCompareImage =
    headlightFilmScene?.image || evCompareScene?.image || wiperCompareScene?.image || compareScene?.image;
  const coverLeftLabel = headlightFilmScene
    ? '対策なし（着雪）'
    : evCompareScene
      ? 'ガソリン車'
      : isWiperEpisode
        ? 'ノーマル（凍結）'
        : '新品（柔軟）';
  const coverRightLabel = headlightFilmScene
    ? '防雪フィルム（視界クリア）'
    : evCompareScene
      ? 'EV（高荷重・高トルク）'
      : isWiperEpisode
        ? 'スノー（密閉）'
        : '経年劣化（硬化）';

  const pickSceneSe = (scene: TimelineScene, idx: number): { file: string; vol: number } => {
    if (idx === 0) return { file: 'audio/se_impact.wav', vol: 0.30 };
    if (
      scene.visual_type === 'summer_cons_rain' ||
      scene.visual_type === 'summer_cons_heat' ||
      scene.visual_type === 'cross_section_old' ||
      scene.visual_type === 'law_fines_table'
    ) {
      return { file: 'audio/se_alert.wav', vol: 0.20 };
    }
    if (
      scene.visual_type === 'summer_pros' ||
      scene.visual_type === 'conclusion' ||
      scene.visual_type === 'outro_cta'
    ) {
      return { file: 'audio/se_chime.wav', vol: 0.22 };
    }
    return { file: 'audio/se_whoosh.wav', vol: 0.20 };
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#060d1a', fontFamily: FONT_FAMILY }}>
      {/* 著作権完全クリアのチャンネル別オリジナルテーマBGM（声の邪魔をしない控えめ音量＋フェード） */}
      <Audio
        src={staticFile(
          timeline.meta.series_header?.includes('宇宙') ||
            timeline.meta.series_header?.includes('科学') ||
            timeline.meta.id.startsWith('sp')
            ? 'audio/bgm_space.mp3'
            : timeline.meta.series_header?.includes('AI') || timeline.meta.id.startsWith('ai')
              ? 'audio/bgm_ai_lab.mp3'
              : 'audio/bgm_meritor.mp3'
        )}
        loop
        volume={(f) =>
          interpolate(
            f,
            [0, 15, Math.max(16, totalFrames - 36), totalFrames],
            [0, 0.12, 0.12, 0],
            { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
          )
        }
      />

      {(() => {
        const isAiLabVideo = Boolean(
          timeline.meta.series_header?.includes('AI') || timeline.meta.id.startsWith('ai')
        );
        const aiBannerLine1 = firstScene?.title_card?.line1;
        const aiBannerLine2 = firstScene?.title_card?.line2;
        const hasAiTopBanner = Boolean(isAiLabVideo && aiBannerLine1 && aiBannerLine2);

        return (
          <>
            {timeline.scenes.map((scene, idx) => {
              const se = pickSceneSe(scene, idx);
              return (
                <Sequence
                  key={scene.id}
                  from={scene.start_frame}
                  durationInFrames={scene.duration_frames}
                >
                  <SceneVisual
                    scene={scene}
                    seriesHeader={timeline.meta.series_header}
                    viralMode={Boolean(timeline.meta.viral_mode)}
                  />
                  <TelopOverlay
                    scene={scene}
                    viralMode={Boolean(timeline.meta.viral_mode)}
                    hideTopBadge={hasAiTopBanner}
                  />
                  {scene.source_tag && (() => {
                    const label = scene.top_label || scene.badge || '解説';
                    const isReal = label.includes('実写') || label.includes('本物');
                    return (
                      <div
                        style={{
                          position: 'absolute',
                          top: hasAiTopBanner ? 245 : 120,
                          left: 32,
                          zIndex: 35,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '6px 14px',
                          borderRadius: 999,
                          backgroundColor: 'rgba(4, 9, 20, 0.74)',
                          border: isReal
                            ? '1.5px solid rgba(52, 211, 153, 0.7)'
                            : '1.5px solid rgba(56, 189, 248, 0.55)',
                          fontFamily: FONT_FAMILY,
                        }}
                      >
                        <span
                          style={{
                            color: isReal ? '#6ee7b7' : '#7dd3fc',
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
                  <Audio src={staticFile(se.file)} volume={se.vol} />
                </Sequence>
              );
            })}

            {/* AI速報ラボ専用：常時固定の2行極太グラデーション上部タイトル */}
            {hasAiTopBanner && aiBannerLine1 && aiBannerLine2 && (
              <AiTopTitleBanner line1={aiBannerLine1} line2={aiBannerLine2} />
            )}
          </>
        );
      })()}

      {/* 冒頭 2.5秒のサムネイル専用カバー（viral_mode時は0秒目から即本編フックで開始！） */}
      {!timeline.meta.viral_mode && isCoverActive && firstScene && (
        (timeline.meta.series_header?.includes('宇宙') ||
          timeline.meta.series_header?.includes('科学') ||
          timeline.meta.id.startsWith('sp')) ? (
          <SpaceThumbnailCover scene={firstScene} />
        ) : (timeline.meta.series_header?.includes('AI') || timeline.meta.id.startsWith('ai')) ? null : (
          <ThumbnailCover
            scene={firstScene}
            compareImage={coverCompareImage}
            leftLabel={coverLeftLabel}
            rightLabel={coverRightLabel}
          />
        )
      )}

      {/* 右上のチャンネルブランドバッジ（AI速報ラボ・viral_mode時は非表示） */}
      {!timeline.meta.viral_mode &&
        !isCoverActive &&
        !(timeline.meta.series_header?.includes('AI') || timeline.meta.id.startsWith('ai')) && (
        <div
          style={{
            position: 'absolute',
            top: 132,
            right: 52,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 18px 8px 10px',
            borderRadius: 999,
            backgroundColor: 'rgba(15, 23, 42, 0.88)',
            border: timeline.meta.series_header
              ? '2px solid rgba(34, 211, 238, 0.78)'
              : '2px solid rgba(251, 191, 36, 0.65)',
            boxShadow: '0 8px 20px rgba(0, 0, 0, 0.45)',
          }}
        >
          <Img
            src={staticFile(
              timeline.meta.series_header?.includes('宇宙') ||
                timeline.meta.series_header?.includes('科学') ||
                timeline.meta.id.startsWith('sp')
                ? 'images/space/space_lab_icon.jpg'
                : timeline.meta.series_header
                  ? 'images/ai_lab_icon.jpg'
                  : 'images/meritor_dog_icon.jpg'
            )}
            style={{
              width: 44,
              height: 44,
              borderRadius: '50%',
              objectFit: 'cover',
            }}
          />
          <span
            style={{
              color: '#f8fafc',
              fontSize: 24,
              fontWeight: 900,
              letterSpacing: 1,
              fontFamily: FONT_FAMILY,
            }}
          >
            {timeline.meta.series_header || 'Meritor'}
          </span>
        </div>
      )}

      {/* 控えめな免責・音声クレジット表記（下部UIに被らない位置） */}
      {!isCoverActive && (
        <div
          style={{
            position: 'absolute',
            bottom: 482,
            left: 52,
            color: 'rgba(203, 213, 225, 0.78)',
            fontSize: 20,
            fontWeight: 600,
            fontFamily: FONT_FAMILY,
          }}
        >
          {timeline.meta.series_header?.includes('宇宙') ||
          timeline.meta.series_header?.includes('科学') ||
          timeline.meta.id.startsWith('sp')
            ? '※NASA・論文等の出典をもとに解説しています'
            : timeline.meta.series_header
              ? '※最新AI情報の要点解説です'
              : '※一般的な構造解説です'}
        </div>
      )}
    </AbsoluteFill>
  );
};
