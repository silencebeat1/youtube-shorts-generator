#!/usr/bin/env python3
"""
完成したショート動画 (.mp4) と YouTube 概要欄テキストを Google Drive に保存するスクリプト。

対応方式:
1. ローカルPCに Google Drive for Desktop が入っている場合:
   環境変数 GOOGLE_DRIVE_LOCAL_DIR に同期フォルダのパスを指定すると、そこへ自動コピーします。
2. gdrive CLI が使える環境の場合:
   指定フォルダ（または自動作成した `YouTube_Shorts_Output` フォルダ）へアップロードします。
"""

import argparse
import json
import os
import shutil
import subprocess
import sys
from datetime import datetime

DEFAULT_FILES = [
    "out/studless_tire_shorts.mp4",
    "out/youtube_metadata.txt",
]


def run_gdrive(args: list[str]) -> str:
    res = subprocess.run(
        ["gdrive", *args],
        capture_output=True,
        text=True,
        check=True,
    )
    return res.stdout.strip()


def find_or_create_folder(folder_name: str) -> str:
    out = run_gdrive(["readonly", "search", "--name-exact", folder_name, "--type", "folder", "--json"])
    items = json.loads(out) if out else []
    if isinstance(items, dict):
        items = items.get("files", [])
    if items:
        return items[0]["id"]

    created = run_gdrive(["mutate", "mkdir", folder_name, "--json"])
    data = json.loads(created)
    return data["id"]


def upload_via_local_sync(files: list[str], sync_dir: str) -> None:
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    dest_dir = os.path.join(sync_dir, f"studless_tire_{stamp}")
    os.makedirs(dest_dir, exist_ok=True)
    for f in files:
        if os.path.exists(f):
            shutil.copy2(f, dest_dir)
            print(f"[ローカルGoogle Drive同期] コピー完了: {os.path.join(dest_dir, os.path.basename(f))}")
        else:
            print(f"[スキップ] ファイルが見つかりません: {f}")


def upload_via_gdrive_cli(files: list[str], folder_id: str | None, folder_name: str) -> None:
    target_folder_id = folder_id or find_or_create_folder(folder_name)
    print(f"Google Drive 保存先フォルダID: {target_folder_id}")
    for f in files:
        if not os.path.exists(f):
            print(f"[スキップ] ファイルが見つかりません: {f}")
            continue
        out = run_gdrive(["mutate", "upload", f, "--parent", target_folder_id])
        print(f"[アップロード完了] {f}\n{out}")


def main() -> None:
    parser = argparse.ArgumentParser(description="完成動画とメタデータを Google Drive へ保存")
    parser.add_argument("--files", nargs="+", default=DEFAULT_FILES, help="保存するファイル一覧")
    parser.add_argument("--folder-id", default=os.environ.get("GDRIVE_FOLDER_ID"), help="Google Drive フォルダID")
    parser.add_argument("--folder-name", default="YouTube_Shorts_Output", help="自動検索・作成するフォルダ名")
    parser.add_argument(
        "--local-dir",
        default=os.environ.get("GOOGLE_DRIVE_LOCAL_DIR"),
        help="Google Drive for Desktop のローカル同期フォルダパス",
    )
    args = parser.parse_args()

    if args.local_dir:
        upload_via_local_sync(args.files, args.local_dir)
        return

    if shutil.which("gdrive"):
        upload_via_gdrive_cli(args.files, args.folder_id, args.folder_name)
        return

    print(
        "[案内] Google Drive への保存先が未設定です。以下のいずれかを行ってください:\n"
        "  1) Google Drive for Desktop を利用している場合:\n"
        "     GOOGLE_DRIVE_LOCAL_DIR=\"G:/マイドライブ/YouTube_Shorts\" python3 upload_to_drive.py\n"
        "  2) gdrive CLI を利用している場合:\n"
        "     python3 upload_to_drive.py --folder-name YouTube_Shorts_Output",
        file=sys.stderr,
    )
    sys.exit(1)


if __name__ == "__main__":
    main()
