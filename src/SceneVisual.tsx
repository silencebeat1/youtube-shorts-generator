import React from 'react';
import {
  Img,
  Loop,
  OffthreadVideo,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { ChartData, TimelineScene, TitleCardData } from './types';
import {
  AiNetworkDiagram,
  AmbientMotionOverlay,
  CarMotionDiagram,
  VoiceWaveBar,
} from './MotionGraphics';

const FONT_FAMILY =
  '"Noto Sans CJK JP", "Noto Sans JP", "Hiragino Kaku Gothic ProN", "Yu Gothic", sans-serif';

interface Props {
  scene: TimelineScene;
  seriesHeader?: string;
  viralMode?: boolean;
}

const ViralSpaceDiagram: React.FC<{
  type: NonNullable<TimelineScene['diagram']>;
  frame: number;
  fps: number;
}> = ({ type, frame, fps }) => {
  const appear = spring({ frame, fps, config: { damping: 14, stiffness: 140 } });

  if (type === 'earth_moon_gap') {
    const planets = [
      { name: '水', r: 9, color: '#9ca3af', cx: 235 },
      { name: '金', r: 16, color: '#fde68a', cx: 274 },
      { name: '火', r: 12, color: '#f97316', cx: 315 },
      { name: '木', r: 78, color: '#d97706', cx: 422 },
      { name: '土', r: 64, color: '#eab308', cx: 586, ring: true },
      { name: '天', r: 30, color: '#38bdf8', cx: 702 },
      { name: '海', r: 29, color: '#3b82f6', cx: 775 },
    ];
    return (
      <svg width="1080" height="608" viewBox="0 0 1080 608" style={{ position: 'absolute', inset: 0 }}>
        {/* 地球と月をつなぐ距離ライン */}
        <line
          x1="125"
          y1="305"
          x2="955"
          y2="305"
          stroke="#fde047"
          strokeWidth="4"
          strokeDasharray="12 10"
          opacity={0.75}
        />
        {/* 地球 */}
        <g transform={`scale(${0.85 + 0.15 * appear})`} style={{ transformOrigin: '115px 305px' }}>
          <circle cx="115" cy="305" r="46" fill="#2563eb" stroke="#93c5fd" strokeWidth="4" />
          <ellipse cx="105" cy="295" rx="18" ry="11" fill="#22c55e" opacity="0.85" />
          <ellipse cx="128" cy="318" rx="14" ry="9" fill="#22c55e" opacity="0.8" />
          <text x="115" y="395" textAnchor="middle" fill="#ffffff" fontSize="34" fontWeight="900" stroke="#020617" strokeWidth="7" paintOrder="stroke">
            地球
          </text>
        </g>
        {/* 月 */}
        <g transform={`scale(${0.85 + 0.15 * appear})`} style={{ transformOrigin: '965px 305px' }}>
          <circle cx="965" cy="305" r="24" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="3" />
          <circle cx="958" cy="298" r="5" fill="#94a3b8" />
          <circle cx="972" cy="312" r="4" fill="#94a3b8" />
          <text x="965" y="395" textAnchor="middle" fill="#ffffff" fontSize="34" fontWeight="900" stroke="#020617" strokeWidth="7" paintOrder="stroke">
            月
          </text>
        </g>
        {/* 間にすっぽり入る全7惑星 */}
        {planets.map((p, idx) => {
          const pPop = spring({
            frame: Math.max(0, frame - (8 + idx * 4)),
            fps,
            config: { damping: 12, stiffness: 170 },
          });
          return (
            <g
              key={p.name}
              transform={`translate(0, ${(1 - pPop) * 40}) scale(${pPop})`}
              style={{ transformOrigin: `${p.cx}px 305px` }}
            >
              {p.ring && (
                <ellipse
                  cx={p.cx}
                  cy="305"
                  rx={p.r * 1.55}
                  ry={p.r * 0.42}
                  fill="none"
                  stroke="#fef08a"
                  strokeWidth="8"
                  transform={`rotate(-16 ${p.cx} 305)`}
                  opacity="0.9"
                />
              )}
              <circle cx={p.cx} cy="305" r={p.r} fill={p.color} stroke="#ffffff" strokeWidth="2.5" />
              <text
                x={p.cx}
                y={305 - p.r - 14}
                textAnchor="middle"
                fill="#fde047"
                fontSize="26"
                fontWeight="900"
                stroke="#020617"
                strokeWidth="6"
                paintOrder="stroke"
              >
                {p.name}
              </text>
            </g>
          );
        })}
        {/* 上部距離アノテーション */}
        <g opacity={appear}>
          <path d="M 115 150 L 115 128 L 965 128 L 965 150" fill="none" stroke="#ff3b30" strokeWidth="5" />
          <text
            x="540"
            y="112"
            textAnchor="middle"
            fill="#fde047"
            fontSize="44"
            fontWeight="900"
            stroke="#020617"
            strokeWidth="10"
            paintOrder="stroke"
          >
            約38万4,400km（全惑星が収まる！）
          </text>
        </g>
      </svg>
    );
  }

  if (type === 'sun_mass_9986') {
    return (
      <svg width="1080" height="608" viewBox="0 0 1080 608" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`scale(${0.9 + 0.1 * appear})`} style={{ transformOrigin: '540px 310px' }}>
          <circle cx="540" cy="310" r="168" fill="#f97316" stroke="#fde047" strokeWidth="8" />
          <text x="540" y="325" textAnchor="middle" fill="#fde047" fontSize="64" fontWeight="900" stroke="#020617" strokeWidth="12" paintOrder="stroke">
            太陽
          </text>
          <text x="540" y="105" textAnchor="middle" fill="#ff3b30" fontSize="58" fontWeight="900" stroke="#020617" strokeWidth="12" paintOrder="stroke">
            約99.86%
          </text>
          <line x1="540" y1="118" x2="540" y2="145" stroke="#ff3b30" strokeWidth="6" />
        </g>
        <circle cx="240" cy="320" r="24" fill="#d97706" stroke="#ffffff" strokeWidth="3" />
        <circle cx="845" cy="320" r="18" fill="#eab308" stroke="#ffffff" strokeWidth="3" />
        <circle cx="170" cy="320" r="7" fill="#38bdf8" />
        <text x="240" y="388" textAnchor="middle" fill="#ffffff" fontSize="28" fontWeight="900" stroke="#020617" strokeWidth="6" paintOrder="stroke">
          他の全惑星 0.14%
        </text>
      </svg>
    );
  }

  if (
    type === 'star_scale_earth_jupiter' ||
    type === 'star_scale_jupiter_sun' ||
    type === 'star_scale_sun_betelgeuse' ||
    type === 'star_scale_betelgeuse_stephenson'
  ) {
    const zoomAnim = interpolate(frame, [0, 120], [0.92, 1.04], { extrapolateRight: 'clamp' });
    const configs = {
      star_scale_earth_jupiter: {
        note: '実際の写真（NASA）× 実寸半径比率',
        leftName: '地球',
        leftSub: '直径 1.27万km',
        leftR: 18,
        leftImg: 'images/space/nasa_earth.jpg',
        leftColor: '#3b82f6',
        rightName: '木星',
        rightSub: '地球の約11倍',
        rightR: 198,
        rightImg: 'images/space/nasa_jupiter.jpg',
        rightGrad: ['#d97706', '#92400e'],
        bottomNote: '地球が約1,300個入る',
      },
      star_scale_jupiter_sun: {
        note: '実際の写真（NASA）× 実寸半径比率',
        leftName: '木星',
        leftSub: '地球の11倍',
        leftR: 20,
        leftImg: 'images/space/nasa_jupiter.jpg',
        leftColor: '#d97706',
        rightName: '太陽',
        rightSub: '地球の約109倍',
        rightR: 202,
        rightImg: 'images/space/nasa_sun.jpg',
        rightGrad: ['#fde047', '#ea580c'],
        bottomNote: '地球が約130万個入る',
      },
      star_scale_sun_betelgeuse: {
        note: '※実寸比率（太陽は1ピクセル未満）',
        leftName: '太陽',
        leftSub: 'ほぼ点レベル',
        leftR: 3,
        leftImg: '',
        leftColor: '#fef08a',
        rightName: 'ベテルギウス',
        rightSub: '太陽の約750倍',
        rightR: 215,
        rightImg: '',
        rightGrad: ['#fb923c', '#991b1b'],
        bottomNote: 'もう見えません。',
      },
      star_scale_betelgeuse_stephenson: {
        note: '※実寸半径比率イメージ（観測史上最大級）',
        leftName: 'ベテルギウス',
        leftSub: '太陽の750倍',
        leftR: 72,
        leftImg: '',
        leftColor: '#ef4444',
        rightName: 'スティーブンソン2-18',
        rightSub: '太陽の約2,150倍',
        rightR: 210,
        rightImg: '',
        rightGrad: ['#fde047', '#dc2626'],
        bottomNote: '土星軌道まで飲み込む怪物',
      },
    } as const;
    const cfg = configs[type];
    const leftCx = 230;
    const rightCx = 685;
    const cy = 320;

    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'rgba(2, 4, 12, 0.72)',
          overflow: 'hidden',
        }}
      >
        {/* 左上の実寸・NASA注記 */}
        <div
          style={{
            position: 'absolute',
            top: 18,
            left: 28,
            fontFamily: FONT_FAMILY,
            fontSize: 22,
            fontWeight: 700,
            color: 'rgba(226, 232, 240, 0.85)',
            textShadow: '0 2px 8px rgba(0,0,0,0.9)',
          }}
        >
          {cfg.note}
        </div>

        {/* 左の星（比較元の星） */}
        <div
          style={{
            position: 'absolute',
            left: leftCx - cfg.leftR,
            top: cy - cfg.leftR,
            width: cfg.leftR * 2,
            height: cfg.leftR * 2,
            borderRadius: '50%',
            overflow: 'hidden',
            background: cfg.leftImg
              ? '#000'
              : `radial-gradient(circle at 35% 35%, #fef08a, ${cfg.leftColor})`,
            boxShadow: `0 0 ${cfg.leftR < 10 ? 16 : 36}px ${cfg.leftColor}`,
            transform: `scale(${appear * zoomAnim})`,
          }}
        >
          {cfg.leftImg && (
            <Img
              src={staticFile(cfg.leftImg)}
              style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.12)' }}
            />
          )}
        </div>
        {/* 左ラベル */}
        <div
          style={{
            position: 'absolute',
            left: leftCx - 160,
            top: cy - Math.max(cfg.leftR, 38) - 74,
            width: 320,
            textAlign: 'center',
            fontFamily: FONT_FAMILY,
            opacity: appear,
          }}
        >
          <div
            style={{
              fontSize: 34,
              fontWeight: 900,
              color: '#ffffff',
              WebkitTextStroke: '7px #020617',
              paintOrder: 'stroke fill',
            }}
          >
            {cfg.leftName}
          </div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#93c5fd' }}>{cfg.leftSub}</div>
        </div>

        {/* 右の星（比較先の巨大な星） */}
        <div
          style={{
            position: 'absolute',
            left: rightCx - cfg.rightR,
            top: cy - cfg.rightR,
            width: cfg.rightR * 2,
            height: cfg.rightR * 2,
            borderRadius: '50%',
            overflow: 'hidden',
            background: cfg.rightImg
              ? '#000'
              : `radial-gradient(circle at 32% 30%, ${cfg.rightGrad[0]} 0%, ${cfg.rightGrad[1]} 75%, #450a0a 100%)`,
            boxShadow: `0 0 70px ${cfg.rightGrad[0]}99`,
            transform: `scale(${(0.86 + 0.14 * appear) * zoomAnim})`,
          }}
        >
          {cfg.rightImg && (
            <Img
              src={staticFile(cfg.rightImg)}
              style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scale(1.08)' }}
            />
          )}
        </div>
        {/* 右ラベル */}
        <div
          style={{
            position: 'absolute',
            left: rightCx - 240,
            top: 26,
            width: 480,
            textAlign: 'center',
            fontFamily: FONT_FAMILY,
            opacity: appear,
          }}
        >
          <div
            style={{
              fontSize: 40,
              fontWeight: 900,
              color: '#fde047',
              WebkitTextStroke: '9px #020617',
              paintOrder: 'stroke fill',
            }}
          >
            {cfg.rightName}
          </div>
          <div
            style={{
              fontSize: 26,
              fontWeight: 900,
              color: '#ffffff',
              WebkitTextStroke: '6px #020617',
              paintOrder: 'stroke fill',
            }}
          >
            {cfg.rightSub}
          </div>
        </div>

        {/* 下部ワンフレーズ（「もう見えません。」等） */}
        <div
          style={{
            position: 'absolute',
            bottom: 22,
            left: 0,
            right: 0,
            textAlign: 'center',
            fontFamily: FONT_FAMILY,
            fontSize: 36,
            fontWeight: 900,
            color: '#ffffff',
            WebkitTextStroke: '8px #020617',
            paintOrder: 'stroke fill',
            opacity: appear,
          }}
        >
          {cfg.bottomNote}
        </div>
      </div>
    );
  }

  // solar_oort_zoom: 黄色い円と拡大線によるスケール比較
  return (
    <svg width="1080" height="608" viewBox="0 0 1080 608" style={{ position: 'absolute', inset: 0 }}>
      <g opacity={appear}>
        {/* 右側：巨大領域 */}
        <circle cx="710" cy="310" r="210" fill="rgba(56,189,248,0.16)" stroke="#93c5fd" strokeWidth="5" strokeDasharray="10 8" />
        <circle cx="710" cy="310" r="26" fill="rgba(250,204,21,0.35)" stroke="#fde047" strokeWidth="6" />
        {/* 黄色い拡大ライン */}
        <line x1="710" y1="284" x2="275" y2="165" stroke="#fde047" strokeWidth="7" />
        <line x1="710" y1="336" x2="275" y2="455" stroke="#fde047" strokeWidth="7" />
        {/* 左側：拡大された太陽系 */}
        <circle cx="275" cy="310" r="145" fill="rgba(15,23,42,0.88)" stroke="#fde047" strokeWidth="8" />
        <circle cx="275" cy="310" r="110" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
        <circle cx="275" cy="310" r="72" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />
        <circle cx="275" cy="310" r="38" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
        <circle cx="275" cy="310" r="16" fill="#facc15" />
      </g>
    </svg>
  );
};

export const SceneVisual: React.FC<Props> = ({ scene, seriesHeader, viralMode = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isSpace = Boolean(
    seriesHeader?.includes('宇宙') ||
      seriesHeader?.includes('科学') ||
      scene.id.startsWith('sp') ||
      scene.image.includes('/space/')
  );
  const isAiLab = Boolean(
    !isSpace &&
      (seriesHeader?.includes('AI') ||
        scene.id.startsWith('ai') ||
        scene.image.includes('ai_lab'))
  );

  const zoom = interpolate(frame, [0, scene.duration_frames], [1.0, 1.07], {
    extrapolateRight: 'clamp',
  });

  const enter = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 120 },
  });

  // バズ仕様（中央16:9集中図解＋上下深宇宙背景＋枠なし極太デカ文字）
  if (viralMode) {
    const isFullBleed9x16 =
      !scene.video && !scene.diagram && Boolean(scene.image?.includes('_9x16_'));

    if (isFullBleed9x16) {
      return (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundColor: '#02040f',
            overflow: 'hidden',
          }}
        >
          <Img
            src={staticFile(scene.image)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${1 + (zoom - 1) * 0.85})`,
              filter: 'brightness(0.95) contrast(1.06)',
            }}
          />
          <AmbientMotionOverlay theme={isSpace ? 'space' : isAiLab ? 'ai' : 'car'} />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(2,4,15,0.28) 0%, rgba(2,4,15,0) 26%, rgba(2,4,15,0) 58%, rgba(2,4,15,0.72) 100%)',
              pointerEvents: 'none',
            }}
          />
          {scene.top_label && (
            <div
              style={{
                position: 'absolute',
                top: 230,
                left: 0,
                right: 0,
                textAlign: 'center',
                fontFamily: FONT_FAMILY,
                fontSize: 64,
                fontWeight: 900,
                color: '#fde047',
                WebkitTextStroke: '14px #020617',
                paintOrder: 'stroke fill',
                textShadow: '0 8px 24px rgba(0,0,0,0.9)',
                transform: `scale(${0.92 + 0.08 * enter})`,
                zIndex: 30,
              }}
            >
              {scene.top_label}
            </div>
          )}
          {scene.visual_type === 'outro_cta' && (
            <div
              style={{
                position: 'absolute',
                top: 1210,
                left: 0,
                right: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 18,
                zIndex: 35,
                transform: `scale(${enter})`,
              }}
            >
              <div
                style={{
                  background: 'linear-gradient(90deg, #dc2626 0%, #ef4444 100%)',
                  color: '#ffffff',
                  fontFamily: FONT_FAMILY,
                  fontSize: 38,
                  fontWeight: 900,
                  padding: '18px 48px',
                  borderRadius: 999,
                  boxShadow: '0 10px 30px rgba(220,38,38,0.55)',
                  border: '4px solid rgba(255,255,255,0.9)',
                }}
              >
                👍 高評価 ＆ チャンネル登録よろしく！
              </div>
              {isSpace && (
                <div
                  style={{
                    padding: '14px 36px',
                    borderRadius: 999,
                    background: 'rgba(15, 23, 42, 0.92)',
                    border: '3px solid #facc15',
                    color: '#fde047',
                    fontFamily: FONT_FAMILY,
                    fontSize: 32,
                    fontWeight: 900,
                    boxShadow: '0 10px 28px rgba(0, 0, 0, 0.75)',
                    transform: `translateY(${Math.sin(frame * 0.24) * 6}px)`,
                  }}
                >
                  ▼ 下の関連動画で14分完全版もチェック！
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: '#02040f',
          overflow: 'hidden',
        }}
      >
        {/* 上下を包む背景（宇宙＝深宇宙星空 / AI＝サイバー背景 / クルマ＝自シーン写真の暗めぼかし） */}
        <Img
          src={staticFile(
            isSpace
              ? 'images/space/bg_space_night_sky.jpg'
              : isAiLab
                ? 'images/ai_lab/bg_ai_agent_hub.jpg'
                : scene.image || 'images/photo_summer_highway.jpg'
          )}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            filter: isSpace
              ? 'brightness(0.46) contrast(1.12)'
              : isAiLab
                ? 'brightness(0.32) blur(8px)'
                : 'brightness(0.28) blur(12px) contrast(1.08)',
            transform: `scale(${1.04 + (zoom - 1) * 0.5})`,
          }}
        />
        <AmbientMotionOverlay theme={isSpace ? 'space' : isAiLab ? 'ai' : 'car'} />

        {/* 画面ど真ん中の 16:9 集中ビジュアル＆図解ウィンドウ（UIと一切被らない黄金領域） */}
        {(() => {
          const isVenusVertical = Boolean(scene.video?.includes('flow_sp13_venus_reverse'));
          return (
        <div
          style={{
            position: 'absolute',
            top: isVenusVertical ? 420 : 520,
            left: 0,
            width: 1080,
            height: isVenusVertical ? 700 : 608,
            overflow: 'hidden',
            backgroundColor: '#040814',
            boxShadow: '0 0 60px rgba(0, 0, 0, 0.92)',
          }}
        >
          {scene.video ? (() => {
            const v = scene.video;
            const startSec = v.includes('flow_sp20_glass_rain')
              ? 4.8
              : v.includes('flow_sp21_andromeda_collide')
                ? 14.0
                : 0;
            const durSec = v.includes('flow_sp20_glass_rain')
              ? 4.2
              : v.includes('flow_sp21_andromeda_collide')
                ? 5.0
                : v.includes('flow_sp24_light_speed_slow')
                  ? 7.0
                  : 8.0;
            return (
            <Loop durationInFrames={Math.max(1, Math.round((fps * durSec) / (scene.video_rate || 1)))}>
              <OffthreadVideo
                src={staticFile(scene.video)}
                startFrom={Math.round(fps * startSec)}
                playbackRate={scene.video_rate || 1}
                muted
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: isVenusVertical ? '50% 56%' : '50% 50%',
                  transform: `scale(${isVenusVertical ? 1 : isAiLab ? 1 + (zoom - 1) * 0.25 : zoom})`,
                  filter: scene.diagram ? 'brightness(0.52) contrast(1.15)' : 'brightness(0.95) contrast(1.06)',
                }}
              />
            </Loop>
            );
          })() : (
            <Img
              src={staticFile(scene.image)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${zoom})`,
                filter: scene.diagram ? 'brightness(0.45) contrast(1.15)' : 'brightness(0.9) contrast(1.1)',
              }}
            />
          )}

          {/* 中央16:9の上に重ねる直感SVG図解 */}
          {scene.diagram && <ViralSpaceDiagram type={scene.diagram} frame={frame} fps={fps} />}

          {/* 図解上部の黄色い極太ラベル（例：「太陽系」「地球 ↔ 月」） */}
          {scene.top_label && (
            <div
              style={{
                position: 'absolute',
                top: 22,
                left: 0,
                right: 0,
                textAlign: 'center',
                fontFamily: FONT_FAMILY,
                fontSize: 64,
                fontWeight: 900,
                color: '#fde047',
                WebkitTextStroke: '14px #020617',
                paintOrder: 'stroke fill',
                textShadow: '0 8px 24px rgba(0,0,0,0.9)',
                transform: `scale(${0.92 + 0.08 * enter})`,
              }}
            >
              {scene.top_label}
            </div>
          )}
        </div>
          );
        })()}

        {/* エンディングCTAピル（outro_cta 時のみ） */}
        {scene.visual_type === 'outro_cta' && (
          <div
            style={{
              position: 'absolute',
              top: 1200,
              left: 0,
              right: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 18,
              zIndex: 35,
              transform: `scale(${enter})`,
            }}
          >
            <div
              style={{
                padding: '18px 42px',
                borderRadius: 999,
                background: 'linear-gradient(90deg, #dc2626 0%, #ef4444 55%, #f59e0b 100%)',
                border: '4px solid #fef08a',
                color: '#ffffff',
                fontSize: 36,
                fontWeight: 900,
                fontFamily: FONT_FAMILY,
                boxShadow: '0 14px 36px rgba(220,38,38,0.55)',
              }}
            >
              🔔 チャンネル登録・👍 高評価よろしく！
            </div>
            {isSpace && (
              <div
                style={{
                  padding: '14px 36px',
                  borderRadius: 999,
                  background: 'rgba(15, 23, 42, 0.92)',
                  border: '3px solid #facc15',
                  color: '#fde047',
                  fontFamily: FONT_FAMILY,
                  fontSize: 32,
                  fontWeight: 900,
                  boxShadow: '0 10px 28px rgba(0, 0, 0, 0.75)',
                  transform: `translateY(${Math.sin(frame * 0.24) * 6}px)`,
                }}
              >
                ▼ 下の関連動画で14分完全版もチェック！
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  const isSquareDiagram =
    !scene.chart &&
    !scene.video &&
    (scene.visual_type === 'cross_section_new' ||
      scene.visual_type === 'cross_section_old' ||
      scene.visual_type === 'summer_pros' ||
      scene.visual_type === 'summer_cons_rain' ||
      scene.visual_type === 'summer_cons_heat');

  const bgFilter =
    scene.chart ||
    scene.visual_type === 'groove_gauge' ||
    scene.visual_type === 'downsize_diagram' ||
    scene.visual_type === 'cost_comparison' ||
    scene.visual_type === 'wiper_comparison' ||
    scene.visual_type === 'law_fines_table'
      ? 'brightness(0.34) blur(4px)'
      : scene.visual_type === 'hook_ice'
        ? 'brightness(0.62)'
        : 'brightness(0.75)';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: '#060d1a',
        overflow: 'hidden',
      }}
    >
      {/* 背景ビジュアル（video が指定されていれば Google Flow 等の MP4 を8秒ループ再生） */}
      {!isSquareDiagram ? (
        scene.video ? (
          <Loop
            durationInFrames={Math.max(
              1,
              Math.round(fps * (scene.video.includes('flow_car39b_') ? 9.5 : 8))
            )}
          >
            <OffthreadVideo
              src={staticFile(scene.video)}
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: scene.video.includes('flow_car39b_') ? 'none' : `scale(${zoom})`,
                filter: scene.video.includes('flow_car39b_') ? 'brightness(0.95)' : bgFilter,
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
              transform: `scale(${zoom})`,
              filter: bgFilter,
            }}
          />
        )
      ) : (
        <>
          {/* ぼかし背景 */}
          <Img
            src={staticFile(scene.image)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              filter: 'brightness(0.22) blur(24px)',
              transform: 'scale(1.15)',
            }}
          />
          {/* 中央上部の3D断面カード */}
          <div
            style={{
              position: 'absolute',
              top: 240,
              left: 60,
              right: 120,
              height: 620,
              borderRadius: 28,
              overflow: 'hidden',
              border:
                scene.visual_type === 'cross_section_old' ||
                scene.visual_type === 'summer_cons_rain' ||
                scene.visual_type === 'summer_cons_heat'
                  ? '3px solid rgba(245, 158, 11, 0.7)'
                  : '3px solid rgba(34, 211, 238, 0.7)',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
              transform: `scale(${interpolate(enter, [0, 1], [0.94, 1])})`,
            }}
          >
            <Img
              src={staticFile(scene.image)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform:
                  scene.visual_type === 'cross_section_new'
                    ? `scale(${zoom * 1.12}) translateX(10%)`
                    : scene.visual_type === 'cross_section_old'
                      ? `scale(${zoom * 1.12}) translateX(-10%)`
                      : `scale(${zoom})`,
              }}
            />

            {/* 新品 vs 劣化のラベルオーバーレイ */}
            {!isSpace &&
              !isAiLab &&
              (scene.visual_type === 'cross_section_new' ||
                scene.visual_type === 'cross_section_old') && (
              <div
                style={{
                  position: 'absolute',
                  top: 24,
                  left: 24,
                  padding: '10px 22px',
                  borderRadius: 999,
                  background:
                    scene.visual_type === 'cross_section_new'
                      ? 'rgba(8, 145, 178, 0.92)'
                      : 'rgba(217, 119, 6, 0.92)',
                  color: '#ffffff',
                  fontSize: 30,
                  fontWeight: 800,
                  letterSpacing: 1,
                }}
              >
                {scene.visual_type === 'cross_section_new'
                  ? '◀ 新品：柔軟ゴム＋深いサイプ'
                  : '経年劣化：硬化＋浅い溝 ▶'}
              </div>
            )}
          </div>
        </>
      )}

      {/* 3D奥行き手前レイヤー（透過PNG等：ゆらゆら揺らさずサイズ変化のみで自然に立体表現） */}
      {scene.foreground_image && !isSquareDiagram && (() => {
        const p = Math.min(1, frame / Math.max(1, scene.duration_frames));
        const motion = scene.foreground_motion || 'approach';
        const fgScale =
          motion === 'approach'
            ? interpolate(p, [0, 1], [0.92, 1.12])
            : interpolate(p, [0, 1], [0.96, 1.05]);
        const fgX =
          motion === 'drift_right'
            ? interpolate(p, [0, 1], [-24, 24])
            : motion === 'drift_left'
              ? interpolate(p, [0, 1], [24, -24])
              : 0;
        return (
          <div
            style={{
              position: 'absolute',
              top: 500,
              left: 0,
              right: 0,
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              pointerEvents: 'none',
            }}
          >
            <Img
              src={staticFile(scene.foreground_image)}
              style={{
                width: '82%',
                maxHeight: 540,
                objectFit: 'contain',
                transform: `translateX(${fgX}px) scale(${fgScale})`,
                filter: 'drop-shadow(0 24px 48px rgba(0, 0, 0, 0.85))',
              }}
            />
          </div>
        );
      })()}

      {/* 上下グラデーション（文字の視認性向上） */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(6,13,26,0.78) 0%, rgba(6,13,26,0.12) 28%, rgba(6,13,26,0.22) 58%, rgba(6,13,26,0.92) 84%, rgba(6,13,26,0.98) 100%)',
        }}
      />

      {/* 常時動くアンビエント・モーショングラフィックス（雪・スピードライン / サイバー光パルス / 宇宙星空） */}
      <AmbientMotionOverlay theme={isSpace ? 'space' : isAiLab ? 'ai' : 'car'} />

      {/* ランキング進行タブ（科学ブレイク風 第3位・第2位・第1位） */}
      {scene.rank_tabs && (
        <RankTabsBar items={scene.rank_tabs.items} activeIndex={scene.rank_tabs.active_index} />
      )}

      {/* 冒頭フックシーン：2.5秒カバー後は固定汎用イラストを被せず、各話専用のFlow動画・写真を主役にする */}
      {scene.title_card && frame < 75 && (
        <ShortsTitleCard titleCard={scene.title_card} />
      )}

      {/* ゴム硬度メーターHUD（新品 vs 経年劣化） */}
      {scene.hud && (
        <HardnessHud
          label={scene.hud.label}
          hardness={scene.hud.hardness}
          status={scene.hud.status}
          danger={scene.visual_type === 'cross_section_old'}
        />
      )}

      {/* 残り溝50% vs 車検1.6mm 比較ゲージ */}
      {scene.visual_type === 'groove_gauge' && <GrooveDepthGauge />}

      {/* インチダウン構造図解（外径そのまま＋ホイール小＋ゴム厚UP） */}
      {scene.visual_type === 'downsize_diagram' && <DownsizeDiagram />}

      {/* インチダウンの価格比較グラフ */}
      {scene.visual_type === 'cost_comparison' && <CostComparisonCard />}

      {/* ノーマル vs スノーワイパー 性能比較表 */}
      {scene.visual_type === 'wiper_comparison' && <WiperComparisonCard />}

      {/* 雪道の違反・反則金一覧表 */}
      {scene.visual_type === 'law_fines_table' && <LawFinesTable />}

      {/* 汎用アニメーション比較グラフカード */}
      {scene.chart && <ComparisonChartCard chart={scene.chart} />}

      {/* メリット・デメリットのチェックリストカード（outro_cta 時は OutroCtaCard と重ならないよう非表示） */}
      {!scene.chart &&
        scene.visual_type !== 'outro_cta' &&
        scene.points &&
        scene.points.length > 0 && (
        <PointsCard
          points={scene.points}
          isPros={scene.visual_type === 'summer_pros'}
        />
      )}

      {/* 衝撃数値・データカード（科学ブレイク風） */}
      {scene.stat_badge && (
        <StatBadgeCard label={scene.stat_badge.label} value={scene.stat_badge.value} />
      )}

      {/* 結論の比較サマリーカード */}
      {scene.visual_type === 'conclusion' && <ConclusionCard />}

      {/* 元気なエンディングCTAカード */}
      {scene.visual_type === 'outro_cta' && <OutroCtaCard isAiLab={isAiLab} isSpace={isSpace} />}

      {/* 音声に合わせて動く洗練された波形ビジュアライザー */}
      {scene.visual_type !== 'outro_cta' && (
        <VoiceWaveBar accent={isSpace ? '#a855f7' : isAiLab ? '#22d3ee' : '#38bdf8'} bottom={516} />
      )}
    </div>
  );
};

const HardnessHud: React.FC<{
  label: string;
  hardness: number;
  status: string;
  danger: boolean;
}> = ({ label, hardness, status, danger }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = spring({ frame: frame - 6, fps, config: { damping: 18 } });
  const animatedVal = Math.round(interpolate(progress, [0, 1], [30, hardness]));
  const barWidth = interpolate(animatedVal, [30, 75], [10, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const accent = danger ? '#f59e0b' : '#22d3ee';

  return (
    <div
      style={{
        position: 'absolute',
        top: 890,
        left: 60,
        right: 120,
        padding: '26px 32px',
        borderRadius: 24,
        backgroundColor: 'rgba(15, 23, 42, 0.88)',
        border: `2px solid ${accent}`,
        boxShadow: '0 14px 36px rgba(0,0,0,0.5)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          marginBottom: 14,
        }}
      >
        <span style={{ color: '#e2e8f0', fontSize: 32, fontWeight: 700 }}>
          {label}｜ゴム硬度目安
        </span>
        <span style={{ color: accent, fontSize: 44, fontWeight: 900 }}>
          {animatedVal}
        </span>
      </div>

      {/* メーターバー（60の壁ライン付き） */}
      <div
        style={{
          position: 'relative',
          height: 22,
          borderRadius: 11,
          backgroundColor: 'rgba(255,255,255,0.14)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${barWidth}%`,
            height: '100%',
            borderRadius: 11,
            background: danger
              ? 'linear-gradient(90deg, #f59e0b, #ef4444)'
              : 'linear-gradient(90deg, #06b6d4, #22d3ee)',
          }}
        />
        {/* 硬度60の危険ライン */}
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
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: 12,
          fontSize: 24,
          color: '#94a3b8',
          fontWeight: 600,
        }}
      >
        <span>柔らかい（氷に密着）</span>
        <span style={{ color: '#fca5a5' }}>▲ 硬度60の壁</span>
        <span style={{ color: accent, fontWeight: 800 }}>{status}</span>
      </div>
    </div>
  );
};

const GrooveDepthGauge: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const anim = spring({ frame: frame - 4, fps, config: { damping: 18 } });

  const bars = [
    {
      label: '新品スタッドレス（100%）',
      mm: '約 9〜10 mm',
      pct: 100,
      color: '#22d3ee',
      note: '氷雪性能 MAX',
    },
    {
      label: '冬タイヤの使用限界（50%）',
      mm: '約 4.5〜5 mm',
      pct: 50,
      color: '#f59e0b',
      note: 'プラットホーム露出＝冬は終了！',
    },
    {
      label: '車検の法的基準（スリップサイン）',
      mm: '1.6 mm',
      pct: 18,
      color: '#ef4444',
      note: '夏タイヤとしての限界（冬は超危険）',
    },
  ];

  return (
    <div
      style={{
        position: 'absolute',
        top: 290,
        left: 60,
        right: 120,
        padding: '38px 36px',
        borderRadius: 28,
        backgroundColor: 'rgba(10, 18, 34, 0.9)',
        border: '2px solid rgba(56, 189, 248, 0.5)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
      }}
    >
      <div
        style={{
          color: '#38bdf8',
          fontSize: 34,
          fontWeight: 800,
          marginBottom: 30,
          letterSpacing: 1,
        }}
      >
        溝の深さ：車検基準と冬タイヤ限界の差
      </div>

      {bars.map((b, idx) => {
        const w = interpolate(anim, [0, 1], [0, b.pct]);
        return (
          <div key={idx} style={{ marginBottom: idx === bars.length - 1 ? 0 : 34 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 10,
                color: '#f8fafc',
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              <span>{b.label}</span>
              <span style={{ color: b.color, fontWeight: 900 }}>{b.mm}</span>
            </div>
            <div
              style={{
                height: 28,
                borderRadius: 14,
                backgroundColor: 'rgba(255,255,255,0.12)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${w}%`,
                  height: '100%',
                  backgroundColor: b.color,
                  borderRadius: 14,
                }}
              />
            </div>
            <div
              style={{
                marginTop: 8,
                color: '#cbd5e1',
                fontSize: 24,
                fontWeight: 600,
              }}
            >
              → {b.note}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const PointsCard: React.FC<{ points: string[]; isPros: boolean }> = ({
  points,
  isPros,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = isPros ? '#22d3ee' : '#f59e0b';
  const icon = isPros ? '✔' : '⚠';

  return (
    <div
      style={{
        position: 'absolute',
        top: 835,
        left: 40,
        right: 120,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      {points.map((pt, i) => {
        const pop = spring({
          frame: frame - i * 8,
          fps,
          config: { damping: 11, stiffness: 260 },
        });
        const slamScale = interpolate(pop, [0, 1], [1.22, 1]);
        return (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: '16px 22px',
              borderRadius: 18,
              backgroundColor: 'rgba(10, 18, 36, 0.93)',
              border: `2px solid ${accent}`,
              borderLeft: `10px solid ${accent}`,
              boxShadow: '0 12px 28px rgba(0, 0, 0, 0.72)',
              opacity: interpolate(pop, [0, 1], [0, 1]),
              transform: `scale(${slamScale})`,
            }}
          >
            <span style={{ color: accent, fontSize: 38, fontWeight: 900, flexShrink: 0 }}>
              {icon}
            </span>
            <span
              style={{
                color: '#ffffff',
                fontSize: 35,
                lineHeight: 1.32,
                fontWeight: 900,
                textWrap: 'balance',
                textShadow: '0 3px 10px rgba(0,0,0,0.9)',
              }}
            >
              {pt}
            </span>
          </div>
        );
      })}
    </div>
  );
};

const ConclusionCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 6, fps, config: { damping: 16 } });

  return (
    <div
      style={{
        position: 'absolute',
        top: 460,
        left: 60,
        right: 120,
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
        opacity: interpolate(pop, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(pop, [0, 1], [30, 0])}px)`,
      }}
    >
      <div
        style={{
          padding: '28px 32px',
          borderRadius: 24,
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          border: '2px solid #22d3ee',
        }}
      >
        <div style={{ color: '#22d3ee', fontSize: 30, fontWeight: 900, marginBottom: 8 }}>
          △ 履き潰しが選択肢になるケース
        </div>
        <div style={{ color: '#f1f5f9', fontSize: 28, fontWeight: 700 }}>
          近所の街乗り中心・雨の日は車間距離をしっかり取れる場合
        </div>
      </div>

      <div
        style={{
          padding: '28px 32px',
          borderRadius: 24,
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          border: '2px solid #f59e0b',
        }}
      >
        <div style={{ color: '#f59e0b', fontSize: 30, fontWeight: 900, marginBottom: 8 }}>
          ◎ 夏タイヤへ交換すべきケース
        </div>
        <div style={{ color: '#f1f5f9', fontSize: 28, fontWeight: 700 }}>
          高速道路・長距離ドライブ・雨天走行が多い場合は交換が安全
        </div>
      </div>
    </div>
  );
};

const ShortsTitleCard: React.FC<{ titleCard: TitleCardData }> = ({ titleCard }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 150 },
  });

  // 0フレーム目からすでに読める状態にし、YouTubeショートのサムネにも映えるようにする
  const scale = interpolate(pop, [0, 1], [0.92, 1]);

  return (
    <div
      style={{
        position: 'absolute',
        top: 255,
        left: 52,
        right: 120,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        transform: `scale(${scale})`,
      }}
    >
      {/* 警告ピルバッジ */}
      <div
        style={{
          padding: '12px 34px',
          borderRadius: 999,
          background: 'linear-gradient(90deg, #dc2626, #f59e0b)',
          color: '#ffffff',
          fontSize: 36,
          fontWeight: 900,
          letterSpacing: 2,
          marginBottom: 24,
          boxShadow: '0 10px 30px rgba(220, 38, 38, 0.55)',
        }}
      >
        {titleCard.eyebrow}
      </div>

      {/* メインインパクトタイトルカード */}
      {(() => {
        const vLen = (s: string) =>
          Array.from(s).reduce((acc, ch) => acc + (/[\x20-\x7e]/.test(ch) ? 0.6 : 1), 0);
        const f1 = Math.min(74, Math.max(42, Math.floor(810 / Math.max(1, vLen(titleCard.line1)))));
        const f2 = Math.min(64, Math.max(38, Math.floor(810 / Math.max(1, vLen(titleCard.line2)))));
        const fAccent = Math.min(62, Math.max(34, Math.floor(750 / Math.max(1, vLen(titleCard.accent)))));
        return (
          <div
            style={{
              width: '100%',
              padding: '38px 26px',
              borderRadius: 32,
              backgroundColor: 'rgba(6, 13, 26, 0.82)',
              border: '3px solid rgba(56, 189, 248, 0.78)',
              boxShadow: '0 24px 70px rgba(0, 0, 0, 0.72)',
            }}
          >
            <div
              style={{
                fontSize: f1,
                lineHeight: 1.18,
                fontWeight: 900,
                color: '#ffffff',
                whiteSpace: 'nowrap',
                textShadow: '0 6px 20px rgba(0, 0, 0, 0.95)',
                marginBottom: 14,
              }}
            >
              {titleCard.line1}
            </div>
            <div
              style={{
                fontSize: f2,
                lineHeight: 1.2,
                fontWeight: 900,
                color: '#e0f2fe',
                whiteSpace: 'nowrap',
                textShadow: '0 5px 16px rgba(0, 0, 0, 0.95)',
                marginBottom: 20,
              }}
            >
              {titleCard.line2}
            </div>
            <div
              style={{
                display: 'inline-block',
                padding: '12px 28px',
                borderRadius: 18,
                background: 'linear-gradient(90deg, #f59e0b, #fbbf24)',
                color: '#0f172a',
                fontSize: fAccent,
                lineHeight: 1.18,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                boxShadow: '0 10px 32px rgba(251, 191, 36, 0.45)',
              }}
            >
              {titleCard.accent}
            </div>
          </div>
        );
      })()}
    </div>
  );
};

const OutroCtaCard: React.FC<{ isAiLab?: boolean; isSpace?: boolean }> = ({
  isAiLab = false,
  isSpace = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 140 } });
  const pulse = 1 + Math.sin(frame / 6) * 0.035;

  return (
    <div
      style={{
        position: 'absolute',
        top: 390,
        left: 56,
        right: 120,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 28,
        opacity: interpolate(pop, [0, 1], [0, 1]),
        transform: `scale(${interpolate(pop, [0, 1], [0.9, 1])})`,
      }}
    >
      <div
        style={{
          width: '100%',
          padding: '38px 34px',
          borderRadius: 30,
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          border: '3px solid #22d3ee',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            color: '#22d3ee',
            fontSize: 36,
            fontWeight: 900,
            marginBottom: 14,
            letterSpacing: 1.5,
          }}
        >
          {isSpace
            ? '🌌 宇宙と科学の「なぜ？」を徹底解説！'
            : isAiLab
              ? '⚡ 最新AIトレンドを1分でキャッチ！'
              : '✔ 今日のポイントを忘れずチェック！'}
        </div>
        <div
          style={{
            color: '#ffffff',
            fontSize: 52,
            lineHeight: 1.32,
            fontWeight: 900,
            textShadow: '0 4px 16px rgba(0,0,0,0.85)',
          }}
        >
          {isSpace
            ? '次の宇宙と科学の謎も'
            : isAiLab
              ? '最新AIを使いこなして'
              : '安全で快適なカーライフを'}
          <br />
          <span style={{ color: isSpace ? '#67e8f9' : '#fbbf24' }}>
            {isSpace
              ? '1分でスッキリ解き明かそう！'
              : isAiLab
                ? '毎日をアップデートしよう！'
                : '楽しんでいきましょう！'}
          </span>
        </div>
      </div>

      {/* 高評価・チャンネル登録の元気なCTAピル */}
      <div
        style={{
          padding: '20px 38px',
          borderRadius: 999,
          background: 'linear-gradient(90deg, #06b6d4, #22d3ee, #fbbf24)',
          color: '#060d1a',
          fontSize: 36,
          fontWeight: 900,
          letterSpacing: 1,
          boxShadow: '0 14px 36px rgba(34, 211, 238, 0.45)',
          transform: `scale(${pulse})`,
        }}
      >
        👍 高評価・チャンネル登録もよろしく！
      </div>

      {/* コメント誘発バッジ（アルゴリズム評価UP） */}
      <div
        style={{
          padding: '14px 30px',
          borderRadius: 18,
          backgroundColor: 'rgba(15, 23, 42, 0.88)',
          border: '2px solid rgba(251, 191, 36, 0.7)',
          color: '#fde68a',
          fontSize: 28,
          fontWeight: 800,
        }}
      >
        {isAiLab
          ? '💬 気になるAIや質問もコメントで教えてね！'
          : '💬 あなたの体験や疑問もコメントで教えてね！'}
      </div>
    </div>
  );
};

const DownsizeDiagram: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 4, fps, config: { damping: 16 } });

  return (
    <div
      style={{
        position: 'absolute',
        top: 290,
        left: 56,
        right: 120,
        padding: '34px 30px',
        borderRadius: 28,
        backgroundColor: 'rgba(10, 18, 34, 0.92)',
        border: '2px solid rgba(56, 189, 248, 0.65)',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
        opacity: interpolate(pop, [0, 1], [0, 1]),
        transform: `scale(${interpolate(pop, [0, 1], [0.94, 1])})`,
      }}
    >
      <div
        style={{
          color: '#38bdf8',
          fontSize: 34,
          fontWeight: 900,
          textAlign: 'center',
          marginBottom: 24,
        }}
      >
        タイヤ外径は同じ！ホイールだけ小さく
      </div>

      {/* 外径が同じことを示す上下ガイドライン＋2つのタイヤSVG */}
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-around', alignItems: 'center', padding: '18px 0' }}>
        <div style={{ position: 'absolute', top: 18, left: 20, right: 20, borderTop: '2px dashed rgba(251,191,36,0.7)' }} />
        <div style={{ position: 'absolute', bottom: 18, left: 20, right: 20, borderTop: '2px dashed rgba(251,191,36,0.7)' }} />

        {/* 純正（例: 18インチ・薄いゴム） */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <svg width="260" height="260" viewBox="0 0 260 260">
            <circle cx="130" cy="130" r="120" fill="#1e293b" stroke="#64748b" strokeWidth="10" />
            <circle cx="130" cy="130" r="88" fill="#cbd5e1" stroke="#94a3b8" strokeWidth="6" />
            <circle cx="130" cy="130" r="26" fill="#334155" />
            <text x="130" y="138" textAnchor="middle" fill="#ffffff" fontSize="24" fontWeight="900">大</text>
          </svg>
          <div style={{ color: '#cbd5e1', fontSize: 30, fontWeight: 800 }}>純正サイズ</div>
          <div style={{ color: '#94a3b8', fontSize: 24, fontWeight: 700 }}>ゴム薄い・高価</div>
        </div>

        <div style={{ color: '#fbbf24', fontSize: 54, fontWeight: 900 }}>▶</div>

        {/* インチダウン（例: 16インチ・厚いゴム） */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
          <svg width="260" height="260" viewBox="0 0 260 260">
            <circle cx="130" cy="130" r="120" fill="#0f172a" stroke="#22d3ee" strokeWidth="12" />
            <circle cx="130" cy="130" r="64" fill="#e2e8f0" stroke="#38bdf8" strokeWidth="6" />
            <circle cx="130" cy="130" r="22" fill="#0f172a" />
            <text x="130" y="138" textAnchor="middle" fill="#ffffff" fontSize="22" fontWeight="900">小</text>
          </svg>
          <div style={{ color: '#22d3ee', fontSize: 30, fontWeight: 900 }}>インチダウン</div>
          <div style={{ color: '#fbbf24', fontSize: 24, fontWeight: 800 }}>ゴム厚い・お得！</div>
        </div>
      </div>

      <div
        style={{
          marginTop: 18,
          textAlign: 'center',
          color: '#fbbf24',
          fontSize: 28,
          fontWeight: 800,
        }}
      >
        ▲ 外径（全体の高さ）はほぼ同じに揃えるのが鉄則
      </div>
    </div>
  );
};

const CostComparisonCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const anim = spring({ frame: frame - 4, fps, config: { damping: 16 } });

  const items = [
    {
      label: '純正サイズ（例：18インチ）',
      price: '高め（100%）',
      pct: 100,
      color: '#ef4444',
      note: '大径タイヤ＆ホイールは価格が跳ね上がりやすい',
    },
    {
      label: '1〜2インチダウン（例：16〜17インチ）',
      price: '約 20〜40% OFF',
      pct: 64,
      color: '#22d3ee',
      note: '4本セットで数万円単位の節約になることも！',
    },
  ];

  return (
    <div
      style={{
        position: 'absolute',
        top: 320,
        left: 56,
        right: 120,
        padding: '38px 34px',
        borderRadius: 28,
        backgroundColor: 'rgba(10, 18, 34, 0.92)',
        border: '2px solid rgba(34, 211, 238, 0.65)',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
      }}
    >
      <div
        style={{
          color: '#fbbf24',
          fontSize: 34,
          fontWeight: 900,
          marginBottom: 32,
        }}
      >
        冬タイヤ4本セットの費用イメージ
      </div>

      {items.map((item, idx) => {
        const w = interpolate(anim, [0, 1], [0, item.pct]);
        return (
          <div key={idx} style={{ marginBottom: idx === 0 ? 38 : 0 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 12,
                color: '#f8fafc',
                fontSize: 28,
                fontWeight: 800,
              }}
            >
              <span>{item.label}</span>
              <span style={{ color: item.color, fontWeight: 900 }}>{item.price}</span>
            </div>
            <div
              style={{
                height: 34,
                borderRadius: 17,
                backgroundColor: 'rgba(255,255,255,0.12)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${w}%`,
                  height: '100%',
                  backgroundColor: item.color,
                  borderRadius: 17,
                }}
              />
            </div>
            <div style={{ marginTop: 10, color: '#cbd5e1', fontSize: 24, fontWeight: 700 }}>
              → {item.note}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const WiperComparisonCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rows = [
    {
      item: '骨組み構造',
      normal: '金属むき出し（凍結しやすい）',
      snow: 'ゴムカバー密閉（凍結防止）',
    },
    {
      item: 'ゴムの性能',
      normal: '低温で硬化・ビビり発生',
      snow: '氷点下でも柔軟な専用ゴム',
    },
    {
      item: '重い雪の除去',
      normal: '押し負けて浮きやすい',
      snow: '厚ブレードでしっかり払う',
    },
  ];

  return (
    <div
      style={{
        position: 'absolute',
        top: 295,
        left: 52,
        right: 138,
        padding: '32px 28px',
        borderRadius: 28,
        backgroundColor: 'rgba(10, 18, 34, 0.93)',
        border: '2px solid rgba(56, 189, 248, 0.65)',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
      }}
    >
      <div
        style={{
          color: '#38bdf8',
          fontSize: 34,
          fontWeight: 900,
          textAlign: 'center',
          marginBottom: 24,
        }}
      >
        ノーマル vs スノーワイパー 徹底比較
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {rows.map((row, idx) => {
          const pop = spring({
            frame: frame - idx * 8,
            fps,
            config: { damping: 16, stiffness: 140 },
          });
          return (
            <div
              key={idx}
              style={{
                padding: '18px 20px',
                borderRadius: 20,
                backgroundColor: 'rgba(30, 41, 59, 0.85)',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                opacity: interpolate(pop, [0, 1], [0, 1]),
                transform: `translateY(${interpolate(pop, [0, 1], [22, 0])}px)`,
              }}
            >
              <div style={{ color: '#fbbf24', fontSize: 26, fontWeight: 900, marginBottom: 10 }}>
                ■ {row.item}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 25, fontWeight: 700 }}>
                <div style={{ color: '#fca5a5' }}>✕ ノーマル：{row.normal}</div>
                <div style={{ color: '#67e8f9' }}>◎ スノー　：{row.snow}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const LawFinesTable: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const items = [
    {
      title: '① ノーマルタイヤで雪道・凍結路走行',
      penalty: '普通車 6,000円',
      sub: '滑り止め義務違反（大型7,000円 / 沖縄除く全国）',
      color: '#f59e0b',
    },
    {
      title: '② チェーン規制区間に未装着で進入',
      penalty: '普通車 7,000円＋2点',
      sub: '通行禁止違反（冬タイヤでもチェーン必須！）',
      color: '#ef4444',
    },
    {
      title: '③ 残り溝50%未満の冬タイヤで走行',
      penalty: '違反対象・事故リスク大',
      sub: 'プラットホーム露出は滑り止め不十分とみなされる恐れ',
      color: '#fb923c',
    },
  ];

  return (
    <div
      style={{
        position: 'absolute',
        top: 295,
        left: 52,
        right: 138,
        padding: '30px 26px',
        borderRadius: 28,
        backgroundColor: 'rgba(10, 18, 34, 0.93)',
        border: '2px solid rgba(245, 158, 11, 0.7)',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.68)',
      }}
    >
      <div
        style={{
          color: '#fbbf24',
          fontSize: 34,
          fontWeight: 900,
          textAlign: 'center',
          marginBottom: 22,
        }}
      >
        雪道の主な交通違反と反則金（目安）
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {items.map((row, idx) => {
          const pop = spring({
            frame: frame - idx * 8,
            fps,
            config: { damping: 16, stiffness: 140 },
          });
          return (
            <div
              key={idx}
              style={{
                padding: '18px 20px',
                borderRadius: 20,
                backgroundColor: 'rgba(30, 41, 59, 0.88)',
                borderLeft: `8px solid ${row.color}`,
                opacity: interpolate(pop, [0, 1], [0, 1]),
                transform: `translateY(${interpolate(pop, [0, 1], [22, 0])}px)`,
              }}
            >
              <div style={{ color: '#f8fafc', fontSize: 26, fontWeight: 800, marginBottom: 6 }}>
                {row.title}
              </div>
              <div style={{ color: row.color, fontSize: 34, fontWeight: 900, marginBottom: 4 }}>
                {row.penalty}
              </div>
              <div style={{ color: '#cbd5e1', fontSize: 22, fontWeight: 600 }}>
                {row.sub}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ComparisonChartCard: React.FC<{ chart: ChartData }> = ({ chart }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cardPop = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 150 },
  });
  const cardScale = interpolate(cardPop, [0, 1], [1.14, 1.0]);
  const cardOpacity = interpolate(cardPop, [0, 0.4, 1], [0, 1, 1]);

  const maxVal = Math.max(
    1,
    ...chart.bars.map((b) => b.max ?? b.value),
  );

  const defaultPalette = ['#ef4444', '#f59e0b', '#22d3ee', '#34d399'];

  return (
    <div
      style={{
        position: 'absolute',
        top: 265,
        left: 44,
        right: 124,
        padding: '32px 28px',
        borderRadius: 28,
        backgroundColor: 'rgba(10, 18, 34, 0.92)',
        border: '3px solid rgba(56, 189, 248, 0.78)',
        boxShadow: '0 24px 64px rgba(0, 0, 0, 0.72)',
        opacity: cardOpacity,
        transform: `scale(${cardScale})`,
      }}
    >
      {/* タイトル */}
      <div
        style={{
          color: '#fbbf24',
          fontSize: 36,
          fontWeight: 900,
          textAlign: 'center',
          lineHeight: 1.25,
          marginBottom: chart.subtitle ? 8 : 24,
          textShadow: '0 3px 10px rgba(0,0,0,0.65)',
        }}
      >
        📊 {chart.title}
      </div>

      {chart.subtitle && (
        <div
          style={{
            color: '#94a3b8',
            fontSize: 23,
            fontWeight: 700,
            textAlign: 'center',
            marginBottom: 24,
          }}
        >
          {chart.subtitle}
        </div>
      )}

      {/* 横棒グラフ一覧 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
        {chart.bars.map((bar, idx) => {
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
          const rowOpacity = interpolate(barSpring, [0, 0.35, 1], [0, 1, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          });
          const barColor = bar.color ?? defaultPalette[idx % defaultPalette.length];

          return (
            <div key={idx} style={{ opacity: rowOpacity }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  marginBottom: 10,
                  gap: 12,
                }}
              >
                <span
                  style={{
                    color: '#f8fafc',
                    fontSize: 29,
                    fontWeight: 800,
                    lineHeight: 1.2,
                  }}
                >
                  {bar.label}
                </span>
                <span
                  style={{
                    color: barColor,
                    fontSize: 32,
                    fontWeight: 900,
                    whiteSpace: 'nowrap',
                    textShadow: '0 2px 8px rgba(0,0,0,0.65)',
                  }}
                >
                  {bar.display}
                </span>
              </div>

              {/* グラフバー */}
              <div
                style={{
                  width: '100%',
                  height: 28,
                  borderRadius: 999,
                  backgroundColor: 'rgba(30, 41, 59, 0.92)',
                  overflow: 'hidden',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                }}
              >
                <div
                  style={{
                    width: `${widthPct}%`,
                    height: '100%',
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${barColor}cc 0%, ${barColor} 100%)`,
                    boxShadow: `0 0 18px ${barColor}88`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const RankTabsBar: React.FC<{ items: string[]; activeIndex: number }> = ({
  items,
  activeIndex,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 14, stiffness: 160 } });

  return (
    <div
      style={{
        position: 'absolute',
        top: 215,
        left: 36,
        right: 36,
        display: 'flex',
        justifyContent: 'center',
        gap: 10,
        zIndex: 22,
        opacity: interpolate(enter, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(enter, [0, 1], [-12, 0])}px)`,
      }}
    >
      {items.map((label, idx) => {
        const isActive = idx === activeIndex;
        return (
          <div
            key={idx}
            style={{
              flex: 1,
              padding: '10px 12px',
              borderRadius: 14,
              backgroundColor: isActive
                ? 'rgba(139, 92, 246, 0.92)'
                : 'rgba(15, 23, 42, 0.82)',
              border: isActive
                ? '2px solid #67e8f9'
                : '1.5px solid rgba(148, 163, 184, 0.35)',
              boxShadow: isActive ? '0 0 22px rgba(103, 232, 249, 0.45)' : 'none',
              textAlign: 'center',
              color: isActive ? '#ffffff' : '#94a3b8',
              fontSize: 23,
              fontWeight: 900,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {label}
          </div>
        );
      })}
    </div>
  );
};

const StatBadgeCard: React.FC<{ label: string; value: string }> = ({ label, value }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame: frame - 4, fps, config: { damping: 14, stiffness: 150 } });
  const barPct = interpolate(enter, [0, 1], [12, 92]);

  return (
    <div
      style={{
        position: 'absolute',
        top: 305,
        left: 44,
        right: 44,
        padding: '18px 24px',
        borderRadius: 20,
        backgroundColor: 'rgba(15, 23, 42, 0.88)',
        border: '2px solid rgba(168, 85, 247, 0.78)',
        boxShadow: '0 14px 36px rgba(0,0,0,0.65), 0 0 24px rgba(168,85,247,0.28)',
        opacity: interpolate(enter, [0, 1], [0, 1]),
        transform: `translateY(${interpolate(enter, [0, 1], [-14, 0])}px)`,
        zIndex: 18,
      }}
    >
      <div style={{ color: '#67e8f9', fontSize: 24, fontWeight: 800, marginBottom: 6 }}>
        {label}
      </div>
      <div
        style={{
          color: '#ffffff',
          fontSize: 40,
          fontWeight: 900,
          marginBottom: 12,
          textShadow: '0 2px 10px rgba(0,0,0,0.8)',
        }}
      >
        {value}
      </div>
      <div
        style={{
          width: '100%',
          height: 10,
          borderRadius: 999,
          backgroundColor: 'rgba(30, 41, 59, 0.9)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${barPct}%`,
            height: '100%',
            borderRadius: 999,
            background: 'linear-gradient(90deg, #22d3ee 0%, #a855f7 100%)',
          }}
        />
      </div>
    </div>
  );
};




