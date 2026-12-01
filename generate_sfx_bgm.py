#!/usr/bin/env python3
"""
YouTube収益化・著作権完全クリア（100%オリジナル生成）の
BGM＆効果音（SE）自動生成スクリプト（標準ライブラリのみ・外部パッケージ不要）

生成ファイル:
- public/audio/bgm_documentary.wav  (65秒・落ち着いた解説ドキュメンタリー風BGM)
- public/audio/se_impact.wav        (冒頭タイトル用の重厚インパクト音)
- public/audio/se_whoosh.wav        (シーン切替の軽快なスウィッシュ音)
- public/audio/se_alert.wav         (注意点・デメリット用の控えめな警告ピコン音)
- public/audio/se_chime.wav         (メリット・まとめ・締め用の明るいチャイム音)
"""

import math
import os
import random
import struct
import wave

SAMPLE_RATE = 44100
OUT_DIR = "public/audio"


def write_wav(path: str, samples: list[float]) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for s in samples:
            clamped = max(-0.98, min(0.98, s))
            frames += struct.pack("<h", int(clamped * 32767))
        wf.writeframes(frames)


def generate_impact() -> None:
    """冒頭フック用の引き締まったドキュメンタリー・ヒット音"""
    dur = 0.55
    n = int(SAMPLE_RATE * dur)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 7.5) * min(1.0, t / 0.008)
        # 110Hz -> 48Hz のサブベースドロップ + 440Hz の控えめなベル
        freq = 48.0 + 70.0 * math.exp(-t * 14.0)
        sub = math.sin(2 * math.pi * freq * t) * 0.72
        bell = math.sin(2 * math.pi * 523.25 * t) * math.exp(-t * 11.0) * 0.18
        out.append((sub + bell) * env)
    write_wav(os.path.join(OUT_DIR, "se_impact.wav"), out)


def generate_whoosh() -> None:
    """シーン切替用の柔らかいスウィッシュ音（ローパス風ノイズ）"""
    dur = 0.26
    n = int(SAMPLE_RATE * dur)
    rng = random.Random(42)
    out = []
    prev = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        env = math.sin(math.pi * (t / dur)) ** 1.6
        raw = rng.uniform(-1.0, 1.0)
        # 簡易ローパスで耳障りな高域をカット
        alpha = 0.08 + 0.14 * math.sin(math.pi * (t / dur))
        prev = prev + alpha * (raw - prev)
        out.append(prev * env * 0.85)
    write_wav(os.path.join(OUT_DIR, "se_whoosh.wav"), out)


def generate_alert() -> None:
    """注意点・デメリット用の控えめなデュアルトーン警告音"""
    dur = 0.32
    n = int(SAMPLE_RATE * dur)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        if t < 0.12:
            env = math.exp(-t * 18.0) * min(1.0, t / 0.005)
            val = math.sin(2 * math.pi * 659.25 * t) * 0.55
        else:
            t2 = t - 0.12
            env = math.exp(-t2 * 14.0) * min(1.0, t2 / 0.005)
            val = math.sin(2 * math.pi * 523.25 * t2) * 0.6
        out.append(val * env)
    write_wav(os.path.join(OUT_DIR, "se_alert.wav"), out)


def generate_chime() -> None:
    """メリット・結論・エンディング用の明るく爽やかな上昇チャイム"""
    dur = 0.48
    n = int(SAMPLE_RATE * dur)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        s1 = math.sin(2 * math.pi * 587.33 * t) * math.exp(-t * 9.0) * min(1.0, t / 0.006)
        s2 = 0.0
        if t >= 0.09:
            t2 = t - 0.09
            s2 = math.sin(2 * math.pi * 880.0 * t2) * math.exp(-t2 * 7.5) * min(1.0, t2 / 0.006)
        out.append((s1 * 0.45 + s2 * 0.50))
    write_wav(os.path.join(OUT_DIR, "se_chime.wav"), out)


def generate_bgm(duration_sec: float = 65.0) -> None:
    """雀松朱司の渋いナレーションを邪魔しない、落ち着いた知的な解説系BGM（112 BPM）"""
    bpm = 112.0
    beat_sec = 60.0 / bpm
    n = int(SAMPLE_RATE * duration_sec)
    # 4小節コード進行（Am - F - C - G）の温かみのあるルート＆アルペジオ周波数
    chords = [
        (110.00, [220.00, 261.63, 329.63, 392.00]),  # Am7
        (87.31, [174.61, 220.00, 261.63, 329.63]),   # Fmaj7
        (130.81, [196.00, 261.63, 329.63, 392.00]),  # C
        (98.00, [196.00, 246.94, 293.66, 392.00]),   # G
    ]
    rng = random.Random(7)
    out = []
    hat_lp = 0.0

    for i in range(n):
        t = i / SAMPLE_RATE
        beat_idx = int(t / beat_sec)
        beat_pos = (t % beat_sec) / beat_sec
        bar_idx = (beat_idx // 4) % len(chords)
        bass_f, arp_notes = chords[bar_idx]

        # 1. 柔らかいローベース（各拍の頭で軽くうねる）
        bass_env = 0.55 + 0.45 * math.exp(-beat_pos * 4.5)
        bass = math.sin(2 * math.pi * bass_f * t) * 0.34 * bass_env

        # 2. 8分音符の落ち着いたテック系プラック（声の帯域を避けて控えめ）
        eighth_idx = int(t / (beat_sec / 2.0))
        eighth_pos = (t % (beat_sec / 2.0)) / (beat_sec / 2.0)
        note_f = arp_notes[eighth_idx % len(arp_notes)]
        arp_env = math.exp(-eighth_pos * 6.5) * min(1.0, eighth_pos / 0.04)
        arp = (
            math.sin(2 * math.pi * note_f * t) * 0.22
            + math.sin(2 * math.pi * note_f * 2.0 * t) * 0.04
        ) * arp_env

        # 3. 柔らかいパッド（背景の厚み）
        pad = (
            math.sin(2 * math.pi * arp_notes[0] * t) * 0.08
            + math.sin(2 * math.pi * arp_notes[2] * t) * 0.06
        )

        # 4. 控えめな4つ打ちキック（拍の頭）＋ 繊細なシェイカー
        kick = 0.0
        if beat_pos < 0.25:
            kt = beat_pos * beat_sec
            kf = 45.0 + 65.0 * math.exp(-kt * 28.0)
            kick = math.sin(2 * math.pi * kf * kt) * math.exp(-kt * 16.0) * 0.30

        raw_n = rng.uniform(-1.0, 1.0)
        hat_lp = hat_lp + 0.25 * (raw_n - hat_lp)
        shaker_env = math.exp(-eighth_pos * 22.0) * (0.045 if eighth_idx % 2 == 1 else 0.02)
        shaker = (raw_n - hat_lp) * shaker_env

        # 全体のフェードイン（0.6秒）・フェードアウト（1.5秒）
        fade = min(1.0, t / 0.6) * min(1.0, max(0.0, (duration_sec - t) / 1.5))
        out.append((bass + arp + pad + kick + shaker) * fade)

    write_wav(os.path.join(OUT_DIR, "bgm_documentary.wav"), out)


def generate_tick(seconds: int) -> None:
    """指定秒数の正確な時計チクタク音（1.0秒ごとにチッ・タッと鳴り、終了直前に合図音）"""
    duration = float(seconds)
    n = int(SAMPLE_RATE * duration)
    out = [0.0] * n
    for sec in range(seconds):
        start_idx = int(sec * SAMPLE_RATE)
        # 交互に少し音程を変えてリアルな時計音（チッ・タッ）にする
        freq = 1480.0 if sec % 2 == 0 else 1180.0
        for i in range(int(0.09 * SAMPLE_RATE)):
            idx = start_idx + i
            if idx >= n:
                break
            t = i / SAMPLE_RATE
            env = math.exp(-t * 65.0)
            click = (
                math.sin(2 * math.pi * freq * t) * 0.65
                + math.sin(2 * math.pi * (freq * 2.1) * t) * 0.35
            ) * env
            out[idx] += click * 0.85
    # 終了 0.18秒前あたりに短いピーン合図
    chime_start = int(max(0.0, duration - 0.18) * SAMPLE_RATE)
    for i in range(n - chime_start):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 14.0)
        out[chime_start + i] += math.sin(2 * math.pi * 1760.0 * t) * env * 0.5
    write_wav(os.path.join(OUT_DIR, f"se_tick_{seconds}s.wav"), out)


def main() -> None:
    generate_impact()
    generate_whoosh()
    generate_alert()
    generate_chime()
    for sec in (5, 7, 8):
        generate_tick(sec)
    generate_bgm()
    print("BGM & SE の生成が完了しました:", OUT_DIR)


if __name__ == "__main__":
    main()
