#!/usr/bin/env python3
"""
VOICEVOX 音声合成 & Remotion タイムライン生成スクリプト
- デフォルト話者: 52 (雀松朱司・ノーマル)
- 標準ライブラリのみ使用（requests 不要でそのまま実行可能）
- --mock オプションで VOICEVOX 未起動時でもレイアウト確認用の仮タイムラインを生成可能
"""

import argparse
import json
import math
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
import wave

DEFAULT_VOICEVOX_URL = os.environ.get("VOICEVOX_URL", "http://localhost:50021")
OUTPUT_AUDIO_DIR = "public/audio"
TIMELINE_PATH = "public/timeline.json"
METADATA_TXT_PATH = "out/youtube_metadata.txt"


def http_post(url: str, params: dict | None = None, json_body: dict | None = None, timeout: int = 30) -> bytes:
    if params:
        query = urllib.parse.urlencode(params)
        url = f"{url}?{query}"

    data = None
    headers = {}
    if json_body is not None:
        data = json.dumps(json_body).encode("utf-8")
        headers["Content-Type"] = "application/json"

    req = urllib.request.Request(url, data=data, headers=headers, method="POST")
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def synthesize_voicevox(
    voicevox_url: str,
    text: str,
    speaker_id: int,
    config: dict,
    wav_path: str,
) -> float:
    # 1. 音声合成用のクエリ作成
    query_bytes = http_post(
        f"{voicevox_url}/audio_query",
        params={"text": text, "speaker": speaker_id},
    )
    query_data = json.loads(query_bytes.decode("utf-8"))

    # 話速・イントネーション・前後の無音調整
    query_data["speedScale"] = config.get("speedScale", 1.12)
    query_data["pitchScale"] = config.get("pitchScale", 0.0)
    query_data["intonationScale"] = config.get("intonationScale", 1.08)
    query_data["prePhonemeLength"] = config.get("prePhonemeLength", 0.08)
    query_data["postPhonemeLength"] = config.get("postPhonemeLength", 0.15)

    # 2. 音声合成（WAVバイナリ取得）
    wav_bytes = http_post(
        f"{voicevox_url}/synthesis",
        params={"speaker": speaker_id},
        json_body=query_data,
        timeout=60,
    )

    with open(wav_path, "wb") as wf:
        wf.write(wav_bytes)

    # 3. WAVの正確な再生時間（秒）を取得
    with wave.open(wav_path, "rb") as wf:
        frames = wf.getnframes()
        rate = wf.getframerate()
        return round(frames / float(rate), 3)


def synthesize_mock_wav(text: str, speed_scale: float, wav_path: str) -> float:
    """VOICEVOX未起動時のプレビュー・テスト用に、文字数から推定した長さの無音WAVを生成"""
    chars_per_sec = 6.2 * speed_scale
    duration = max(2.2, round(len(text) / chars_per_sec, 2))
    sample_rate = 24000
    n_frames = int(sample_rate * duration)

    with wave.open(wav_path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(b"\x00\x00" * n_frames)

    return duration


def export_youtube_metadata(meta: dict, config: dict) -> None:
    os.makedirs(os.path.dirname(METADATA_TXT_PATH), exist_ok=True)
    speaker_name = config.get("speaker_name", "雀松朱司")
    tags_line = ", ".join(meta.get("tags", []))
    content = (
        f"=== YouTubeショート タイトル ===\n"
        f"{meta.get('title', '')}\n\n"
        f"=== 概要欄（クレジット表記済み） ===\n"
        f"{meta.get('description', '')}\n\n"
        f"=== タグ ===\n"
        f"{tags_line}\n\n"
        f"=== 使用音声 ===\n"
        f"VOICEVOX:{speaker_name} (speaker_id: {config.get('speaker_id')})\n"
    )
    with open(METADATA_TXT_PATH, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"メタデータ出力完了: {METADATA_TXT_PATH}")


def generate_voice(script_path: str, voicevox_url: str, speaker_override: int | None, mock: bool) -> None:
    os.makedirs(OUTPUT_AUDIO_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(TIMELINE_PATH), exist_ok=True)

    with open(script_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    meta = data.get("video_meta", {})
    fps = int(meta.get("fps", 30))
    template = meta.get("template", "default")
    default_cover_sec = 5.0 if template == "mystery_chibi" else 0.0
    cover_sec = float(meta.get("cover_sec", default_cover_sec))
    cover_frames = max(0, round(cover_sec * fps))
    config = data["voicevox_config"]
    speaker_id = speaker_override if speaker_override is not None else int(config["speaker_id"])
    padding_sec = float(config.get("padding_sec", 0.25))

    print(
        f"モード: {'MOCK(仮音声)' if mock else 'VOICEVOX'} | "
        f"話者ID: {speaker_id} ({config.get('speaker_name', '不明')})"
    )

    cover_audio_file = ""
    if cover_frames > 0:
        cover_narration = meta.get("cover_narration")
        if cover_narration is None and template == "mystery_chibi":
            first_tc = (data.get("scenes") or [{}])[0].get("title_card") or {}
            line1 = first_tc.get("line1", "").strip()
            line2 = first_tc.get("line2", "").strip()
            ep_sub = meta.get("episode_subtitle", "").strip()
            if line1 or line2:
                joined = "、".join(part for part in (line1, line2) if part)
                cover_narration = f"1分ミステリー。{joined}。"
            elif ep_sub:
                cover_narration = f"1分ミステリー。{ep_sub}。"
        if cover_narration:
            cover_wav_path = os.path.join(OUTPUT_AUDIO_DIR, "cover_title.wav")
            cover_voice_cfg = {
                **config,
                "speedScale": min(float(config.get("speedScale", 1.19)), 1.12),
                "intonationScale": max(float(config.get("intonationScale", 1.1)), 1.12),
            }
            try:
                if mock:
                    cover_audio_sec = synthesize_mock_wav(
                        cover_narration, cover_voice_cfg["speedScale"], cover_wav_path
                    )
                else:
                    cover_audio_sec = synthesize_voicevox(
                        voicevox_url, cover_narration, speaker_id, cover_voice_cfg, cover_wav_path
                    )
            except urllib.error.URLError as e:
                print(
                    f"\n[エラー] VOICEVOX Engine ({voicevox_url}) に接続できませんでした: {e}",
                    file=sys.stderr,
                )
                sys.exit(1)
            cover_audio_file = "audio/cover_title.wav"
            # 冒頭0.33秒のインパクトSE余韻後に読み上げるため、音声が途切れない最低尺を確保
            min_cover_sec = round(cover_audio_sec + 0.55, 2)
            if min_cover_sec > cover_sec:
                cover_sec = min_cover_sec
                cover_frames = max(0, round(cover_sec * fps))
            print(
                f"独立タイトル画面: {cover_sec:.2f}秒 ({cover_frames}f) | "
                f"タイトル音声: {cover_audio_sec:.2f}秒「{cover_narration}」"
            )
        else:
            print(f"独立タイトル画面: {cover_sec:.2f}秒 ({cover_frames}f)")

    scenes_out = []
    current_frame = cover_frames

    for scene in data["scenes"]:
        scene_id = scene["id"]
        text = scene["narration"]
        wav_path = os.path.join(OUTPUT_AUDIO_DIR, f"{scene_id}.wav")

        silent_sec = scene.get("silent_sec")
        if silent_sec is not None:
            audio_sec = float(silent_sec)
            sr = 24000
            with wave.open(wav_path, "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(sr)
                wf.writeframes(b"\x00\x00" * int(round(audio_sec * sr)))
            total_scene_sec = round(audio_sec, 3)
            duration_frames = max(1, round(total_scene_sec * fps))
        else:
            try:
                scene_config = {**config, **(scene.get("voice_override") or {})}
                if mock:
                    audio_sec = synthesize_mock_wav(text, scene_config.get("speedScale", 1.18), wav_path)
                else:
                    audio_sec = synthesize_voicevox(voicevox_url, text, speaker_id, scene_config, wav_path)
            except urllib.error.URLError as e:
                print(
                    f"\n[エラー] VOICEVOX Engine ({voicevox_url}) に接続できませんでした: {e}\n"
                    "  1) VOICEVOX アプリまたは VOICEVOX Engine を起動してください。\n"
                    "  2) テストだけ行いたい場合は `python3 generate_voice.py --mock` を実行してください。",
                    file=sys.stderr,
                )
                sys.exit(1)

            total_scene_sec = round(audio_sec + padding_sec, 3)
            duration_frames = max(1, math.ceil(total_scene_sec * fps))

        scenes_out.append({
            "id": scene_id,
            "badge": scene.get("badge", ""),
            "audio_file": f"audio/{scene_id}.wav",
            "audio_duration_sec": audio_sec,
            "duration_sec": total_scene_sec,
            "start_frame": current_frame,
            "duration_frames": duration_frames,
            "visual_type": scene["visual_type"],
            "image": scene.get("image", ""),
            "telop": scene["telop"],
            "highlight": scene.get("highlight", ""),
            "title_card": scene.get("title_card"),
            "hud": scene.get("hud"),
            "points": scene.get("points", []),
            "pose": scene.get("pose", ""),
            "stage": scene.get("stage", ""),
            "burst_text": scene.get("burst_text", ""),
            "sub_text": scene.get("sub_text", ""),
        })
        current_frame += duration_frames
        print(f"生成完了: {scene_id} (音声 {audio_sec:.2f}秒 / シーン {total_scene_sec:.2f}秒 / {duration_frames}f)")

    total_sec = round(current_frame / fps, 2)
    timeline_payload = {
        "meta": {
            "id": meta.get("id", "shorts_video"),
            "title": meta.get("title", ""),
            "template": template,
            "series_header": meta.get("series_header", ""),
            "episode_subtitle": meta.get("episode_subtitle", ""),
            "cover_sec": cover_sec,
            "cover_frames": cover_frames,
            "cover_audio_file": cover_audio_file,
            "fps": fps,
            "width": int(meta.get("width", 1080)),
            "height": int(meta.get("height", 1920)),
            "total_frames": current_frame,
            "total_duration_sec": total_sec,
            "speaker_id": speaker_id,
            "speaker_name": config.get("speaker_name", "雀松朱司"),
            "is_mock_audio": mock,
        },
        "scenes": scenes_out,
    }

    with open(TIMELINE_PATH, "w", encoding="utf-8") as tf:
        json.dump(timeline_payload, tf, ensure_ascii=False, indent=2)

    print(f"\nタイムライン出力完了: {TIMELINE_PATH} (合計 {total_sec:.2f}秒 / {current_frame}フレーム)")
    if total_sec > 59.5:
        print("[注意] 合計時間が60秒に近いか超えています。YouTubeショート用にspeedScaleを上げるか台本を短縮してください。")

    export_youtube_metadata(meta, config)


def main() -> None:
    parser = argparse.ArgumentParser(description="VOICEVOX音声＋Remotionタイムライン生成")
    parser.add_argument("--script", default="script.json", help="台本JSONパス")
    parser.add_argument("--url", default=DEFAULT_VOICEVOX_URL, help="VOICEVOX Engine URL")
    parser.add_argument("--speaker", type=int, default=None, help="話者IDを上書き (例: 52)")
    parser.add_argument("--mock", action="store_true", help="VOICEVOXなしで仮の無音WAVとタイムラインを生成")
    args = parser.parse_args()

    generate_voice(args.script, args.url, args.speaker, args.mock)


if __name__ == "__main__":
    main()
