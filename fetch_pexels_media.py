#!/usr/bin/env python3
"""
Pexels API から商用利用可能・クレジット不要のリアル実写写真を自動取得するスクリプト。
- 標準ライブラリのみ使用（追加パッケージ不要）
- 環境変数 PEXELS_API_KEY が未設定の場合は既存のローカル画像へ自動フォールバック
- 取得した写真の出典・ライセンス記録を out/media_credits.txt に保存
"""

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

PEXELS_API_URL = "https://api.pexels.com/v1/search"
IMAGES_DIR = "public/images"
CREDITS_PATH = "out/media_credits.txt"
USER_AGENT = "YouTubeShortsGenerator/1.0"


def search_pexels_photo(api_key: str, query: str, orientation: str = "portrait") -> dict | None:
    params = urllib.parse.urlencode({
        "query": query,
        "orientation": orientation,
        "per_page": 5,
        "size": "large",
    })
    req = urllib.request.Request(
        f"{PEXELS_API_URL}?{params}",
        headers={
            "Authorization": api_key,
            "User-Agent": USER_AGENT,
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    photos = data.get("photos", [])
    return photos[0] if photos else None


def download_file(url: str, dest_path: str) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as resp:
        content = resp.read()
    with open(dest_path, "wb") as f:
        f.write(content)


def main() -> None:
    script_path = sys.argv[1] if len(sys.argv) > 1 else "script.json"
    api_key = os.environ.get("PEXELS_API_KEY", "").strip()

    os.makedirs(IMAGES_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(CREDITS_PATH), exist_ok=True)

    with open(script_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    if not api_key:
        print("[情報] PEXELS_API_KEY が未設定のため、既存のローカル画像を使用します。")
        return

    credits_lines = [
        "=== 使用した実写写真（Pexels License：無料・商用利用可・クレジット表記不要） ===",
        "",
    ]
    updated = False

    for scene in data.get("scenes", []):
        query = scene.get("pexels_query")
        if not query:
            continue

        scene_id = scene["id"]
        orientation = scene.get("pexels_orientation", "portrait")
        out_rel = f"images/pexels_{scene_id}.jpg"
        out_path = os.path.join("public", out_rel)

        try:
            photo = search_pexels_photo(api_key, query, orientation)
            if not photo:
                print(f"[警告] Pexels検索結果なし ({scene_id}: '{query}') -> フォールバック使用")
                continue

            src = photo.get("src", {})
            img_url = src.get("large2x") or src.get("portrait") or src.get("large") or src.get("original")
            if not img_url:
                continue

            download_file(img_url, out_path)
            scene["image"] = out_rel
            updated = True

            photographer = photo.get("photographer", "Unknown")
            page_url = photo.get("url", "")
            credits_lines.append(f"- {scene_id} ({query}): Photo by {photographer} on Pexels ({page_url})")
            print(f"[Pexels取得完了] {scene_id} <- {out_rel} (by {photographer})")

        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as e:
            print(f"[警告] Pexels取得失敗 ({scene_id}): {e} -> フォールバック使用", file=sys.stderr)

    if updated:
        with open(script_path, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        with open(CREDITS_PATH, "w", encoding="utf-8") as cf:
            cf.write("\n".join(credits_lines) + "\n")
        print(f"実写写真の反映とクレジット記録が完了しました: {CREDITS_PATH}")


if __name__ == "__main__":
    main()
