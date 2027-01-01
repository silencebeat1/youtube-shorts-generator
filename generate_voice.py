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
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
import wave

DEFAULT_VOICEVOX_URL = os.environ.get("VOICEVOX_URL", "http://localhost:50021")
OUTPUT_AUDIO_DIR = "public/audio"
TIMELINE_PATH = "public/timeline.json"
METADATA_TXT_PATH = "out/youtube_metadata.txt"


# VOICEVOX 読み間違い防止辞書（テロップの漢字は変えず、読み上げ用テキストだけ補正）
VOICEVOX_EXACT_REPLACEMENTS = [
    # 道・車関連の誤読対策
    ("峠道", "とうげみち"),
    ("雪道", "ゆきみち"),
    ("夜道", "よみち"),
    ("坂道", "さかみち"),
    ("山道", "やまみち"),
    ("冬道", "ふゆみち"),
    ("履き潰し", "はきつぶし"),
    ("履き替え", "はきかえ"),
    ("滑り止め", "すべりどめ"),
    ("暖機運転", "だんきうんてん"),
    ("融雪剤", "ゆうせつざい"),
    ("偏摩耗", "へんまもう"),
    ("A/C", "えーしー"),
    ("Ａ／Ｃ", "えーしー"),
    ("冷風", "れいふう"),
    ("冷気", "れいき"),
    ("風量", "ふうりょう"),
    ("1ぷん", "いっぷん"),
    ("１ぷん", "いっぷん"),
    ("1分", "いっぷん"),
    ("１分", "いっぷん"),
    ("4WD", "よんダブリューディー"),
    ("2WD", "にダブリューディー"),
    ("FF車", "エフエフしゃ"),
    ("FR車", "エフアールしゃ"),
    ("SUV", "エスユーブイ"),
    ("Meritor", "メリトール"),
    ("Muse", "ミューズ"),
    ("Spaces", "スペース"),
    ("Chrome", "クローム"),
    ("ChatGPT", "チャットジーピーティー"),
    ("Gemini Agent", "ジェミニ・エージェント"),
    ("Gemini", "ジェミニ"),
    ("Claude", "クロード"),
    ("Skydive", "スカイダイブ"),
    ("GPT-6.3", "ジーピーティー・ロクテンサン"),
    ("GPT-6.2", "ジーピーティー・ロクテンニ"),
    ("Astra", "アストラ"),
    ("Apple Watch", "アップルウォッチ"),
    ("YouTube", "ユーチューブ"),
    ("宇宙・科学ラボ", "うちゅうかがくラボ"),
    ("トップ3", "トップスリー"),
    ("トップ３", "トップスリー"),
    ("TOP3", "トップスリー"),
    ("TOP 3", "トップスリー"),
    ("Top3", "トップスリー"),
    ("Top 3", "トップスリー"),
    ("ナノバナナ3", "ナノバナナスリー"),
    ("ナノバナナ３", "ナノバナナスリー"),
    ("Nano Banana 3", "ナノバナナスリー"),
    ("NanoBanana 3", "ナノバナナスリー"),
    ("NanoBanana3", "ナノバナナスリー"),
    ("お前ら", "みなさん"),
    ("おまえら", "みなさん"),
    ("お前", "あなた"),
    ("おまえ", "あなた"),
    # 惑星名の読み間違い防止（「金星」を相撲の「きんぼし」と誤読するのを防止）
    ("金星", "きんせい"),
    ("水星", "すいせい"),
    ("火星", "かせい"),
    ("木星", "もくせい"),
    ("土星の環", "どせいのわ"),
    ("土星", "どせい"),
    ("明けの明星", "あけのみょうじょう"),
    # 科学・地理用語の読み間違い防止
    ("大西洋", "たいせいよう"),
    ("熱水噴出孔", "ねっすいふんしゅつこう"),
    ("一筋", "ひとすじ"),
    ("文明の灯", "ぶんめいのともしび"),
    ("星間", "せいかん"),
    ("何十億年", "なんじゅうおくねん"),
    ("何十おく年", "なんじゅうおくねん"),
    ("何億年", "なんおくねん"),
    ("同じ道", "おなじみち"),
    ("大赤斑", "だいせきはん"),
    ("どんな風", "どんなふう"),
    ("こんな風", "こんなふう"),
    ("そんな風", "そんなふう"),
    ("どういう風", "どういうふう"),
    ("こういう風", "こういうふう"),
    ("季節風", "きせつふう"),
    ("北風", "きたかぜ"),
    ("内気循環", "ないきじゅんかん"),
    ("内気", "ないき"),
    ("Codex Cloud", "コーデックスクラウド"),
    ("Codex", "コーデックス"),
    ("AI Mode", "エーアイモード"),
    ("OpenAI", "オープンエーアイ"),
    ("Google", "グーグル"),
    ("Anthropic", "アンソロピック"),
    ("SpaceX", "スペースエックス"),
    ("Meta", "メタ"),
    ("Gmail", "ジーメール"),
    ("Xcode", "エックスコード"),
    ("JAF Mate", "ジャフメイト"),
    ("Plus・Pro・Business", "プラス、プロ、ビジネス"),
    ("ChatGPT・Gemini・Claude", "チャットジーピーティー、ジェミニ、クロード"),
    ("R（リバース）", "アール、リバース"),
    ("輪止め", "わどめ"),
    ("→", "、"),
    ("どちらの方が", "どちらのほうが"),
    ("どちらの方", "どちらのほう"),
    # ナゾトレ漢字・時計・記号の読み間違い防止
    ("長針", "ちょうしん"),
    ("短針", "たんしん"),
    ("1画", "いっかく"),
    ("１画", "いっかく"),
    ("「甲」", "「こう」"),
    ("「申」", "「しん」"),
    ("「晶」", "「しょう」"),
    ("「昱」", "「いく」"),
    ("「昌」", "「しょう」"),
    ("「由」", "「ゆ」"),
    ("「田」", "「た」"),
    ("「日」", "「にち」"),
    ("「木」", "「き」"),
    ("「森」", "「もり」"),
    ("「口」", "「くち」"),
    ("数億年", "すうおくねん"),
    ("何万年", "なんまんねん"),
    ("何千年", "なんぜんねん"),
    ("何百年", "なんびゃくねん"),
    ("何十年", "なんじゅうねん"),
    # 記号・間の取り方（スラッシュ・ダッシュ・三点リーダーは読点へ、中黒は息継ぎしないよう除去）
    ("／", "、"),
    ("——", "、"),
    ("…", "、"),
]

# 人を指す「方」を確実に「かた」と読ませるパターン（「安い方」「良い方」等は対象外）
PERSON_KATA_PATTERN = re.compile(
    r"(お住まい|お持ち|購入する|購入される|買われる|買う|検討中|迷っている|走る|行く|使う|頼む|乗る|運転する|"
    r"気になる|気になった|初めて|多い|少ない|不安な|知らない|困っている|探している|視聴者|皆さん|そんな|という|ある|いる|ない|"
    r"良かった|よかった|面白かった|おもしろかった|参考になった|思った|感じた|驚いた|興味がある|興味のある|"
    r"した|された|されている|予定がある|予定の)の?方(?=[^向法面式])"
)


_TENS_YOMI = {
    "1": "じゅう", "2": "にじゅう", "3": "さんじゅう", "4": "よんじゅう",
    "5": "ごじゅう", "6": "ろくじゅう", "7": "ななじゅう", "8": "はちじゅう", "9": "きゅうじゅう",
    "１": "じゅう", "２": "にじゅう", "３": "さんじゅう", "４": "よんじゅう",
    "５": "ごじゅう", "６": "ろくじゅう", "７": "ななじゅう", "８": "はちじゅう", "９": "きゅうじゅう",
}


def normalize_for_voicevox(text: str) -> str:
    s = text
    # 人を指す「方」を「かた」に変換
    s = PERSON_KATA_PATTERN.sub(lambda m: m.group(0)[:-1] + "かた", s)
    # 「橋の上や」「氷の上で」等の「の上」が「のうわ」と誤読されるのを防止
    s = re.sub(r"の上([はがをにものへやで、。])", r"のうえ\1", s)
    # 単独の「方へ」「方が」「方は」「方も」「方の」「方を」「方に」で直前が動詞連体形/「の」の場合
    s = re.sub(r"(?<!どちら)(の方)([はがをにものへ、。])", r"のかた\2", s)
    # 数字の「4」の読み補正（4年→よねん、14年→じゅうよねん、2024年→にせんにじゅうよねん 等）
    s = re.sub(
        r"(?<![0-9０-９.,])20([0-9０-９])[4４](?:年|ねん)",
        lambda m: "にせん" + ("" if m.group(1) in ("0", "０") else _TENS_YOMI[m.group(1)]) + "よねん",
        s,
    )
    s = re.sub(
        r"(?<![0-9０-９.,])([1-9１-９])[4４](?:年|ねん)",
        lambda m: _TENS_YOMI[m.group(1)] + "よねん",
        s,
    )
    s = re.sub(r"(?<![0-9０-９.,])[4４](?:年|ねん)", "よねん", s)
    s = re.sub(r"(?<![0-9０-９.,])[4４](?:人|にん)", "よにん", s)
    s = re.sub(r"(?<![0-9０-９.,])[4４](?:時|じ)(?!間?[0-9０-９])", "よじ", s)
    # 10分・20分・30分・40分…90分の読み補正（じゅっぷん・にじゅっぷん・さんじゅっぷん・よんじゅっぷん 等）
    s = re.sub(
        r"(?<![0-9０-９.,])([1-9１-９])[0０](?:分|ぷん|ふん)(間)?",
        lambda m: _TENS_YOMI[m.group(1)][:-1] + ("っぷんかん" if m.group(2) else "っぷん"),
        s,
    )
    # 「〜」「～」がVOICEVOXで無音スキップされるのを防止（「3〜5年」→「3から5年」）
    s = re.sub(r"([0-9０-９一二三四五六七八九十百千万億兆]+(?:[万億兆]?[円歳年ヶ月日時間分秒本回個倍%％kKmMcCgG]?))\s*[〜～]\s*([0-9０-９一二三四五六七八九十百千万億兆]+)", r"\1から\2", s)
    s = re.sub(r"([ぁ-んァ-ヶ一-龥A-Za-z0-9])\s*[〜～]\s*([ぁ-んァ-ヶ一-龥A-Za-z0-9])", r"\1から\2", s)
    # 本数「2本〜10本」の読み補正（4本→よんほん、4本セット→よんほんせっと 等）
    s = re.sub(r"(?<![0-9０-９.,])[4４](?:本|ほん|ぽん|ぼん)", "よんほん", s)
    s = re.sub(r"(?<![一二三四五六七八九十百千万億0-9０-９])四本", "よんほん", s)
    s = re.sub(r"(?<![0-9０-９.,])[2２]本", "にほん", s)
    s = re.sub(r"(?<![0-9０-９.,])[3３]本", "さんぼん", s)
    s = re.sub(r"(?<![0-9０-９.,])[6６]本", "ろっぽん", s)
    s = re.sub(r"(?<![0-9０-９.,])[8８]本", "はっぽん", s)
    s = re.sub(r"(?<![0-9０-９.,])10本", "じゅっぽん", s)
    # 「1本」「1兆」「1回」「1階」の読み補正（21本・21回等の複数桁には誤爆しないよう保護）
    s = re.sub(r"(?<![0-9０-９.,])[1１](?:本|ぽん|ほん)", "いっぽん", s)
    s = re.sub(r"(?<![一二三四五六七八九十百千万億0-9０-９])一本", "いっぽん", s)
    s = re.sub(r"(?<![0-9０-９.,])[1１](?:兆|ちょう)", "いっちょう", s)
    s = re.sub(r"(?<![一二三四五六七八九十百千万億0-9０-９])一兆", "いっちょう", s)
    s = re.sub(r"(?<![0-9０-９.,])[1１](?:回|階|かい)", "いっかい", s)
    s = re.sub(r"(?<![一二三四五六七八九十百千万億0-9０-９])一(?:回|階)", "いっかい", s)
    # 数値+m を「めーとる」に統一（mm・mph等の英字連続は除外）
    s = re.sub(r"(\d+(?:\.\d+)?)m(?![a-zA-Z])", r"\1めーとる", s)
    for src, dst in VOICEVOX_EXACT_REPLACEMENTS:
        s = s.replace(src, dst)
    # カタカナ語や複合語の中黒「・」で不自然な息継ぎが入らないよう除去
    s = re.sub(r"([ァ-ヶーヴ])・([ァ-ヶーヴ])", r"\1\2", s)
    s = s.replace("・", "、")
    # カギカッコ「」『』がVOICEVOXで不自然な息継ぎ（ポーズ）を生むのを防止（画面テロップには影響なし）
    s = s.replace("「", "").replace("」", "").replace("『", "").replace("』", "")
    # 語尾の「ですか〜」「ますかー」等の棒読み長音を自然な疑問・語りかけへ整形
    s = re.sub(r"(ですか|ますか|でしょうか|かな|よね|だね|ですね)[〜ー]+([？?！!。.]?)", r"\1\2", s)
    s = re.sub(r"[〜ー]+([？?！!。.])$", r"\1", s)
    # 連続読点を整理
    s = re.sub(r"、{2,}", "、", s)
    return s


def http_post(url: str, params: dict | None = None, json_body: dict | None = None, timeout: int = 60, retries: int = 3) -> bytes:
    import time
    if params:
        query = urllib.parse.urlencode(params)
        url = f"{url}?{query}"

    data = None
    headers = {}
    if json_body is not None:
        data = json.dumps(json_body).encode("utf-8")
        headers["Content-Type"] = "application/json"

    last_err = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, data=data, headers=headers, method="POST")
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return resp.read()
        except Exception as e:
            last_err = e
            if attempt < retries - 1:
                time.sleep(2 * (attempt + 1))
    raise last_err


def apply_expressive_ending(query_data: dict, text: str, is_last_scene: bool) -> None:
    """語尾の「〜ですか？」「〜でしょうか？」等が棒読みにならないよう、最後の抑揚と長さを自然に調整"""
    phrases = query_data.get("accent_phrases")
    if not phrases:
        return
    stripped = text.strip()
    is_question = stripped.endswith(("？", "?")) or any(
        stripped.endswith(suf) for suf in ("ですか", "ますか", "でしょうか", "でしたか", "ますよね", "ですよね")
    )
    if not (is_last_scene or is_question):
        return

    last_phrase = phrases[-1]
    moras = last_phrase.get("moras", [])
    voiced = [m for m in moras if float(m.get("pitch", 0.0)) > 0.0]
    if not voiced:
        return

    if is_question:
        last_phrase["is_interrogative"] = True
        if len(voiced) >= 2:
            # 「す」をわずかに下げて「か」を自然に上げ、棒読みの平坦さを解消
            voiced[-2]["pitch"] = round(max(3.5, float(voiced[-2]["pitch"]) - 0.08), 3)
        voiced[-1]["pitch"] = round(float(voiced[-1]["pitch"]) + 0.28, 3)
        if float(voiced[-1].get("vowel_length", 0.0)) > 0.20:
            voiced[-1]["vowel_length"] = 0.20
    elif is_last_scene:
        voiced[-1]["pitch"] = round(float(voiced[-1]["pitch"]) + 0.14, 3)
        if float(voiced[-1].get("vowel_length", 0.0)) > 0.22:
            voiced[-1]["vowel_length"] = 0.22


def synthesize_voicevox(
    voicevox_url: str,
    text: str,
    speaker_id: int,
    config: dict,
    wav_path: str,
    is_last_scene: bool = False,
) -> float:
    text = normalize_for_voicevox(text)
    # 1. 音声合成用のクエリ作成
    query_bytes = http_post(
        f"{voicevox_url}/audio_query",
        params={"text": text, "speaker": speaker_id},
    )
    query_data = json.loads(query_bytes.decode("utf-8"))

    # 話速・イントネーション・前後の無音調整（最終シーンは少し感情・抑揚を強める）
    base_intonation = float(config.get("intonationScale", 1.08))
    query_data["speedScale"] = config.get("speedScale", 1.12)
    query_data["pitchScale"] = config.get("pitchScale", 0.0)
    query_data["intonationScale"] = max(base_intonation, 1.24) if is_last_scene else base_intonation
    query_data["prePhonemeLength"] = config.get("prePhonemeLength", 0.08)
    query_data["postPhonemeLength"] = config.get("postPhonemeLength", 0.15)
    if "pauseLengthScale" in query_data:
        query_data["pauseLengthScale"] = config.get("pauseLengthScale", 0.78)

    apply_expressive_ending(query_data, text, is_last_scene)

    # 2. 音声合成（WAVバイナリ取得）
    wav_bytes = http_post(
        f"{voicevox_url}/synthesis",
        params={"speaker": speaker_id},
        json_body=query_data,
        timeout=180,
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

    meta = data.get("video_meta") or {
        k: data[k]
        for k in (
            "id",
            "title",
            "description",
            "template",
            "series_header",
            "episode_subtitle",
            "viral_mode",
            "fps",
            "width",
            "height",
        )
        if k in data
    }
    fps = int(meta.get("fps", 30))
    config = data["voicevox_config"]
    speaker_id = speaker_override if speaker_override is not None else int(config["speaker_id"])
    padding_sec = float(config.get("padding_sec", 0.25))

    is_space = "space_" in script_path or "宇宙" in str(meta.get("series_header", ""))
    car_only_visuals = {"cross_section_new", "cross_section_old", "groove_gauge", "downsize_diagram", "wiper_comparison", "law_fines_table"}
    if is_space and meta.get("template", "default") == "default":
        bad = [s.get("id") for s in data.get("scenes", []) if s.get("visual_type") in car_only_visuals and not s.get("diagram") and not s.get("stage")]
        if bad:
            raise ValueError(f"宇宙スクリプトに車・タイヤ専用visual_typeが混入しています: {bad}")

    print(
        f"モード: {'MOCK(仮音声)' if mock else 'VOICEVOX'} | "
        f"話者ID: {speaker_id} ({config.get('speaker_name', '不明')})"
    )

    scenes_out = []
    current_frame = 0

    total_scenes = len(data["scenes"])
    for idx, scene in enumerate(data["scenes"]):
        scene_id = scene["id"]
        text = scene["narration"]
        wav_path = os.path.join(OUTPUT_AUDIO_DIR, f"{scene_id}.wav")
        is_last_scene = idx == total_scenes - 1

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
                    audio_sec = synthesize_voicevox(voicevox_url, text, speaker_id, scene_config, wav_path, is_last_scene=is_last_scene)
            except urllib.error.URLError as e:
                print(
                    f"\n[エラー] VOICEVOX Engine ({voicevox_url}) に接続できませんでした: {e}\n"
                    "  1) VOICEVOX アプリまたは VOICEVOX Engine を起動してください。\n"
                    "  2) テストだけ行いたい場合は `python3 generate_voice.py --mock` を実行してください。",
                    file=sys.stderr,
                )
                sys.exit(1)

            scene_pad = max(padding_sec, 0.85) if is_last_scene else padding_sec
            total_scene_sec = round(audio_sec + scene_pad, 3)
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
            "video": scene.get("video", ""),
            "video_rate": scene.get("video_rate"),
            "foreground_image": scene.get("foreground_image", ""),
            "foreground_motion": scene.get("foreground_motion", ""),
            "telop": scene["telop"],
            "highlight": scene.get("highlight", ""),
            "title_card": scene.get("title_card"),
            "hud": scene.get("hud"),
            "points": scene.get("points", []),
            "pose": scene.get("pose", ""),
            "stage": scene.get("stage", ""),
            "burst_text": scene.get("burst_text", ""),
            "sub_text": scene.get("sub_text", ""),
            "chart": scene.get("chart"),
            "rank_tabs": scene.get("rank_tabs"),
            "stat_badge": scene.get("stat_badge"),
            "diagram": scene.get("diagram"),
            "telop_style": scene.get("telop_style", "normal"),
            "top_label": scene.get("top_label", ""),
            "source_tag": scene.get("source_tag", ""),
        })
        current_frame += duration_frames
        print(f"生成完了: {scene_id} (音声 {audio_sec:.2f}秒 / シーン {total_scene_sec:.2f}秒 / {duration_frames}f)")

    # AIラボショートで全シーン同じ背景や動画なしの場合、シーンごとに異なる背景画像＋動く背景動画を自動ローテーション
    is_ai_short = (int(meta.get("width", 1080)) == 1080) and (
        "AI" in str(meta.get("series_header", ""))
        or str(meta.get("id", "")).startswith("ai")
        or "ai_scripts" in script_path
    )
    if is_ai_short and scenes_out:
        ai_bg_pool = [
            "images/ai_lab/bg_ai_3d_spatial_9x16.jpg",
            "images/ai_lab/bg_ai_quantum_chip_9x16.jpg",
            "images/ai_lab/bg_ai_agent_hub.jpg",
            "images/ai_lab/bg_ai_3way_compare.jpg",
            "images/ai_lab/bg_ai_daily_flow.jpg",
            "images/ai_lab/bg_ai_privacy_shield.jpg",
            "images/ai_lab/bg_ai_chrome_ext.jpg",
            "images/ai_lab/bg_ai_memory_focus.jpg",
            "images/ai_lab/bg_ai_pricing_plans.jpg",
            "images/ai_lab/bg_ai_spaces_app.jpg",
            "images/ai_lab/bg_ai_voice_mode.jpg",
            "images/ai_lab/bg_ai_travel_plan.jpg",
        ]
        ai_video_pool = [
            "videos/flow_ai16_holo_layers.mp4",
            "videos/flow_ai34_sakana_code.mp4",
            "videos/flow_ai10_memory_brain.mp4",
            "videos/flow_ai_phone_holo.mp4",
            "videos/flow_ai18_doc_scan_core.mp4",
            "videos/flow_ai_tasks.mp4",
            "videos/flow_ai07_voice_intro.mp4",
            "videos/flow_ai01_muse_intro.mp4",
        ]
        seed = sum(ord(c) for c in str(meta.get("id", "ai")))
        unique_imgs = {s.get("image", "") for s in scenes_out if s.get("image")}
        has_any_vid = any(s.get("video") for s in scenes_out)
        if len(unique_imgs) <= 1:
            for i, sc in enumerate(scenes_out):
                sc["image"] = ai_bg_pool[(seed + i) % len(ai_bg_pool)]
        if not has_any_vid:
            for i, sc in enumerate(scenes_out):
                sc["video"] = ai_video_pool[(seed + i) % len(ai_video_pool)]

    total_sec = round(current_frame / fps, 2)
    timeline_payload = {
        "meta": {
            "id": meta.get("id", "shorts_video"),
            "title": meta.get("title", ""),
            "template": meta.get("template", "default"),
            "series_header": meta.get("series_header", ""),
            "episode_subtitle": meta.get("episode_subtitle", ""),
            "viral_mode": bool(meta.get("viral_mode", False)),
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
