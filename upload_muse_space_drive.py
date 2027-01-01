#!/usr/bin/env python3
"""
Download unuploaded MP4 video(s) from the public Google Drive folder
`Muse_Space_AutoUpload` and upload them directly to the Space & Science Lab
YouTube channel via upload_to_youtube.py.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

import gdown

DEFAULT_FOLDER_ID = "1QVT7ZdB8soSutIpaUdo_gSVkZBoOqiiN"
PUBLISHED_PATH = "space_scripts/muse_published.json"


def load_published(path: str) -> dict:
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    return {"published_ids": [], "published_names": []}


def save_published(path: str, data: dict) -> None:
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--folder-id", default=DEFAULT_FOLDER_ID)
    parser.add_argument("--max-upload", type=int, default=1)
    parser.add_argument("--privacy", default="public")
    args = parser.parse_args()

    url = f"https://drive.google.com/drive/folders/{args.folder_id}"
    print(f"Checking Google Drive folder: {url}")
    try:
        items = gdown.download_folder(url=url, skip_download=True, quiet=True, remaining_ok=True)
    except Exception as e:
        print(f"Drive folder listing returned no files or error: {e}")
        items = []

    if not items:
        print("No files found in Muse_Space_AutoUpload. Exiting cleanly.")
        return

    # Map basename -> items by extension
    by_name = {}
    mp4_items = []
    for it in items:
        name = os.path.basename(it.path)
        by_name[name] = it
        if name.lower().endswith(".mp4"):
            mp4_items.append((name, it))

    mp4_items.sort(key=lambda x: x[0])
    pub = load_published(PUBLISHED_PATH)
    pub_ids = set(pub.get("published_ids", []))
    pub_names = set(pub.get("published_names", []))

    pending = [
        (name, it) for name, it in mp4_items
        if it.id not in pub_ids and name not in pub_names
    ]

    if not pending:
        print(f"All {len(mp4_items)} MP4 file(s) already uploaded. Nothing to do.")
        return

    uploaded_count = 0
    with tempfile.TemporaryDirectory() as tmpdir:
        for name, it in pending[: args.max_upload]:
            stem = os.path.splitext(name)[0]
            mp4_local = os.path.join(tmpdir, name)
            print(f"Downloading MP4: {name} (id={it.id})")
            gdown.download(id=it.id, output=mp4_local, quiet=False)

            # Optional matching .json metadata
            meta_obj = {
                "video_meta": {
                    "id": f"muse_{stem}",
                    "series_header": "宇宙・科学ラボ",
                    "title": f"{stem} #宇宙 #科学 #NASA #Shorts",
                    "description": f"{stem}\n\n#宇宙 #科学 #NASA #雑学 #Shorts",
                    "tags": ["宇宙", "科学", "NASA", "雑学", "Shorts"],
                }
            }
            json_item = by_name.get(f"{stem}.json")
            if json_item:
                json_local = os.path.join(tmpdir, f"{stem}.json")
                gdown.download(id=json_item.id, output=json_local, quiet=True)
                with open(json_local, "r", encoding="utf-8-sig") as jf:
                    raw_meta = json.load(jf)
                vm = raw_meta.get("video_meta", raw_meta)
                if vm.get("title"):
                    meta_obj["video_meta"]["title"] = vm["title"]
                if vm.get("description"):
                    meta_obj["video_meta"]["description"] = vm["description"]
                if vm.get("tags"):
                    meta_obj["video_meta"]["tags"] = vm["tags"]

            script_json_path = os.path.join(tmpdir, "upload_meta.json")
            with open(script_json_path, "w", encoding="utf-8") as sf:
                json.dump(meta_obj, sf, ensure_ascii=False, indent=2)

            # Optional matching thumbnail (.jpg / .png)
            thumb_local = ""
            for ext in (".jpg", ".jpeg", ".png"):
                t_item = by_name.get(f"{stem}{ext}")
                if t_item:
                    thumb_local = os.path.join(tmpdir, f"{stem}{ext}")
                    gdown.download(id=t_item.id, output=thumb_local, quiet=True)
                    break

            cmd = [
                sys.executable,
                "upload_to_youtube.py",
                "--video", mp4_local,
                "--script", script_json_path,
                "--category", "28",
                "--privacy", args.privacy,
                "--related-long-json", "space_long_scripts/latest_video.json",
            ]
            if thumb_local:
                cmd.extend(["--thumbnail", thumb_local])

            print("Running:", " ".join(cmd))
            subprocess.run(cmd, check=True)

            pub.setdefault("published_ids", []).append(it.id)
            pub.setdefault("published_names", []).append(name)
            save_published(PUBLISHED_PATH, pub)
            uploaded_count += 1
            print(f"Successfully uploaded {name}!")

    print(f"Done. Uploaded {uploaded_count} video(s).")


if __name__ == "__main__":
    main()
