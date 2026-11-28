#!/usr/bin/env python3
"""
毎日自動実行（cron）時に、まだ未公開の次の台本JSONを --dir（デフォルト scripts）から自動選択するスクリプト。
- --mark <script_path> を渡すと <dir>/published.json に公開済みとして記録する。
"""

import argparse
import glob
import json
import os


def published_path(scripts_dir: str) -> str:
    return os.path.join(scripts_dir, "published.json")


def load_published(scripts_dir: str) -> list[str]:
    path = published_path(scripts_dir)
    if not os.path.exists(path):
        return []
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f).get("published", [])


def save_published(scripts_dir: str, items: list[str]) -> None:
    path = published_path(scripts_dir)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump({"published": items}, f, ensure_ascii=False, indent=2)


def pick_next_script(scripts_dir: str) -> str | None:
    published = set(load_published(scripts_dir))
    candidates = sorted(
        p for p in glob.glob(os.path.join(scripts_dir, "*.json"))
        if os.path.basename(p) != "published.json"
    )
    for path in candidates:
        if path not in published:
            return path
    return None


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dir", default="scripts", help="台本フォルダ（デフォルト: scripts）")
    parser.add_argument("--mark", help="公開済みとして記録するスクリプトパス")
    args = parser.parse_args()

    if args.mark:
        items = load_published(args.dir)
        if args.mark not in items:
            items.append(args.mark)
            save_published(args.dir, items)
        print(f"Marked as published ({args.dir}): {args.mark}")
        return

    next_script = pick_next_script(args.dir)
    if next_script:
        print(next_script)
    else:
        print("", end="")


if __name__ == "__main__":
    main()
