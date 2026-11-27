#!/usr/bin/env python3
"""
毎日自動実行（cron）時に、まだ未公開の次の台本JSONを scripts/ から自動選択するスクリプト。
- --mark <script_path> を渡すと scripts/published.json に公開済みとして記録する。
"""

import argparse
import glob
import json
import os
import sys

PUBLISHED_PATH = "scripts/published.json"


def load_published() -> list[str]:
    if not os.path.exists(PUBLISHED_PATH):
        return []
    with open(PUBLISHED_PATH, "r", encoding="utf-8") as f:
        return json.load(f).get("published", [])


def save_published(items: list[str]) -> None:
    os.makedirs(os.path.dirname(PUBLISHED_PATH), exist_ok=True)
    with open(PUBLISHED_PATH, "w", encoding="utf-8") as f:
        json.dump({"published": items}, f, ensure_ascii=False, indent=2)


def pick_next_script() -> str | None:
    published = set(load_published())
    candidates = sorted(
        p for p in glob.glob("scripts/*.json")
        if os.path.basename(p) != "published.json"
    )
    for path in candidates:
        if path not in published:
            return path
    return None


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--mark", help="公開済みとして記録するスクリプトパス")
    args = parser.parse_args()

    if args.mark:
        items = load_published()
        if args.mark not in items:
            items.append(args.mark)
            save_published(items)
        print(f"Marked as published: {args.mark}")
        return

    next_script = pick_next_script()
    if next_script:
        print(next_script)
    else:
        print("", end="")


if __name__ == "__main__":
    main()
