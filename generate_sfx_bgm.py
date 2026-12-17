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
    write_wav(os.path.join(OUT_DIR, "bgm_meritor.wav"), out)


def generate_bgm_space(duration_sec: float = 65.0) -> None:
    """宇宙・科学ラボ専用テーマBGM（84 BPM・インターステラー／NHKスペシャル風の荘厳な宇宙アンビエント＋静かなピアノ）"""
    bpm = 84.0
    beat_sec = 60.0 / bpm
    n = int(SAMPLE_RATE * duration_sec)
    chords = [
        (65.41, [261.63, 311.13, 392.00, 587.33]),  # Cm9
        (51.91, [207.65, 261.63, 311.13, 392.00]),  # Abmaj7
        (77.78, [311.13, 392.00, 466.16, 587.33]),  # Ebmaj7
        (58.27, [233.08, 293.66, 349.23, 523.25]),  # Bbadd9
    ]
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        beat_idx = int(t / beat_sec)
        beat_pos = (t % beat_sec) / beat_sec
        bar_idx = (beat_idx // 4) % len(chords)
        bass_f, notes = chords[bar_idx]

        breath = 0.78 + 0.22 * math.sin(2 * math.pi * (t / (beat_sec * 8.0)))
        pad = (
            math.sin(2 * math.pi * bass_f * 2.0 * t) * 0.16
            + math.sin(2 * math.pi * (notes[0] * 0.5) * t) * 0.12
            + math.sin(2 * math.pi * (notes[1] * 0.5 + 0.35) * t) * 0.10
            + math.sin(2 * math.pi * (notes[2] * 0.5 - 0.30) * t) * 0.09
        ) * breath

        step_idx = int(t / (beat_sec * 0.5))
        step_pos = (t % (beat_sec * 0.5)) / (beat_sec * 0.5)
        pattern = [0, 2, 3, 2, 1, 2, 3, 1]
        nf = notes[pattern[step_idx % len(pattern)]]
        piano_env = math.exp(-step_pos * 3.8) * min(1.0, step_pos / 0.025)
        piano = (
            math.sin(2 * math.pi * nf * t) * 0.24
            + math.sin(2 * math.pi * nf * 2.0 * t) * 0.06 * math.exp(-step_pos * 7.0)
        ) * piano_env

        sub = 0.0
        if beat_idx % 4 == 0 and beat_pos < 0.8:
            sub = math.sin(2 * math.pi * bass_f * t) * math.exp(-beat_pos * 2.4) * 0.26

        fade = min(1.0, t / 1.0) * min(1.0, max(0.0, (duration_sec - t) / 2.0))
        out.append((pad + piano + sub) * fade)

    write_wav(os.path.join(OUT_DIR, "bgm_space.wav"), out)


def generate_bgm_mystery(duration_sec: float = 65.0) -> None:
    """1分ミステリー探偵局専用テーマBGM（96 BPM・時計の秒針＋怪しげな探偵ピチカート＆ビブラフォン）"""
    bpm = 96.0
    beat_sec = 60.0 / bpm
    n = int(SAMPLE_RATE * duration_sec)
    chords = [
        (73.42, [293.66, 349.23, 440.00, 523.25]),  # Dm7
        (58.27, [233.08, 293.66, 349.23, 440.00]),  # Bbmaj7
        (98.00, [196.00, 233.08, 293.66, 349.23]),  # Gm7
        (55.00, [220.00, 277.18, 329.63, 392.00]),  # A7
    ]
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        beat_idx = int(t / beat_sec)
        beat_pos = (t % beat_sec) / beat_sec
        bar_idx = (beat_idx // 4) % len(chords)
        bass_f, notes = chords[bar_idx]

        walk_mult = [1.0, 1.0, 1.189, 1.122][beat_idx % 4]
        pizz_env = math.exp(-beat_pos * 7.5) * min(1.0, beat_pos / 0.015)
        bass = math.sin(2 * math.pi * (bass_f * 2.0 * walk_mult) * t) * 0.30 * pizz_env

        eighth_idx = int(t / (beat_sec * 0.5))
        eighth_pos = (t % (beat_sec * 0.5)) / (beat_sec * 0.5)
        trem = 0.85 + 0.15 * math.sin(2 * math.pi * 6.0 * t)
        vibe = 0.0
        if eighth_idx % 2 == 0:
            vf = notes[(eighth_idx // 2) % len(notes)]
            v_env = math.exp(-eighth_pos * 4.5) * min(1.0, eighth_pos / 0.02)
            vibe = math.sin(2 * math.pi * vf * t) * 0.22 * v_env * trem

        tick = 0.0
        if beat_pos < 0.06:
            tk_f = 1350.0 if beat_idx % 2 == 0 else 1080.0
            tick = math.sin(2 * math.pi * tk_f * t) * math.exp(-beat_pos * 65.0) * 0.12

        pad = math.sin(2 * math.pi * notes[0] * t) * 0.07 + math.sin(2 * math.pi * notes[1] * t) * 0.05

        fade = min(1.0, t / 0.6) * min(1.0, max(0.0, (duration_sec - t) / 1.5))
        out.append((bass + vibe + tick + pad) * fade)

    write_wav(os.path.join(OUT_DIR, "bgm_mystery.wav"), out)


def generate_bgm_ai_lab(duration_sec: float = 65.0) -> None:
    """1分AI速報ラボ専用テーマBGM（124 BPM・近未来サイバーニュース風の軽快なテックパルス）"""
    bpm = 124.0
    beat_sec = 60.0 / bpm
    n = int(SAMPLE_RATE * duration_sec)
    chords = [
        (82.41, [329.63, 392.00, 493.88, 587.33]),  # Em7
        (65.41, [261.63, 329.63, 392.00, 493.88]),  # Cmaj7
        (98.00, [293.66, 392.00, 493.88, 587.33]),  # G
        (73.42, [293.66, 369.99, 440.00, 587.33]),  # D
    ]
    rng = random.Random(19)
    out = []
    hp = 0.0
    for i in range(n):
        t = i / SAMPLE_RATE
        beat_idx = int(t / beat_sec)
        beat_pos = (t % beat_sec) / beat_sec
        bar_idx = (beat_idx // 4) % len(chords)
        bass_f, notes = chords[bar_idx]

        eighth_idx = int(t / (beat_sec * 0.5))
        eighth_pos = (t % (beat_sec * 0.5)) / (beat_sec * 0.5)
        b_env = math.exp(-eighth_pos * 5.0) * min(1.0, eighth_pos / 0.02)
        bass = math.sin(2 * math.pi * bass_f * t) * 0.30 * b_env

        sixteenth_idx = int(t / (beat_sec * 0.25))
        sixteenth_pos = (t % (beat_sec * 0.25)) / (beat_sec * 0.25)
        af = notes[sixteenth_idx % len(notes)]
        a_env = math.exp(-sixteenth_pos * 6.5) * min(1.0, sixteenth_pos / 0.03)
        arp = math.sin(2 * math.pi * af * t) * 0.17 * a_env

        kick = 0.0
        if beat_pos < 0.20:
            kt = beat_pos * beat_sec
            kf = 48.0 + 70.0 * math.exp(-kt * 32.0)
            kick = math.sin(2 * math.pi * kf * kt) * math.exp(-kt * 18.0) * 0.26

        raw = rng.uniform(-1.0, 1.0)
        hp = hp + 0.30 * (raw - hp)
        hat = (raw - hp) * math.exp(-eighth_pos * 26.0) * (0.04 if eighth_idx % 2 == 1 else 0.015)

        pad = math.sin(2 * math.pi * notes[0] * 0.5 * t) * 0.07

        fade = min(1.0, t / 0.5) * min(1.0, max(0.0, (duration_sec - t) / 1.5))
        out.append((bass + arp + kick + hat + pad) * fade)

    write_wav(os.path.join(OUT_DIR, "bgm_ai_lab.wav"), out)


def generate_tick_5s() -> None:
    """5秒間の正確な時計チクタク音（1.0秒ごとにチッ・チッと鳴り、終了直前に合図音）"""
    duration = 5.0
    n = int(SAMPLE_RATE * duration)
    out = [0.0] * n
    for sec in range(5):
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
    # 4.82秒あたりに短いピーン合図
    chime_start = int(4.82 * SAMPLE_RATE)
    for i in range(n - chime_start):
        t = i / SAMPLE_RATE
        env = math.exp(-t * 14.0)
        out[chime_start + i] += math.sin(2 * math.pi * 1760.0 * t) * env * 0.5
    write_wav(os.path.join(OUT_DIR, "se_tick_5s.wav"), out)


def main() -> None:
    generate_impact()
    generate_whoosh()
    generate_alert()
    generate_chime()
    generate_tick_5s()
    generate_bgm()
    generate_bgm_space()
    generate_bgm_mystery()
    generate_bgm_ai_lab()
    print("4チャンネル別テーマBGM & SE の生成が完了しました:", OUT_DIR)


if __name__ == "__main__":
    main()
