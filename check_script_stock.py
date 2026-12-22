#!/usr/bin/env python3
"""
全4チャンネル（ショート4種＋長尺2種）の未公開台本残数を点検するスクリプト。
- 残数が閾値以下のチャンネルを検出し、script_stock_status.json を更新する。
- --notify-issue 指定時は GitHub Issue（既存アラートがあれば更新）で通知し、
  全チャンネルが閾値を上回ったら自動でクローズする。
- 外部パッケージ不要（Python標準ライブラリのみ）。
"""

import argparse
import datetime as dt
import glob
import json
import os
import sys
import urllib.error
import urllib.request

IGNORE_FILES = {"published.json", "latest_video.json"}
ALERT_ISSUE_TITLE = "【台本補充アラート】残数が少なくなっているチャンネルがあります"

CHANNELS = [
    {
        "dir": "scripts",
        "label": "Meritor（クルマ系ショート）",
        "threshold": 4,
        "posts_per_day": 2.0,
        "target_restock": 6,
    },
    {
        "dir": "long_scripts",
        "label": "Meritor（クルマ系ロング 16:9）",
        "threshold": 1,
        "posts_per_day": 3.0 / 7.0,
        "target_restock": 2,
    },
    {
        "dir": "ai_scripts",
        "label": "1分AI速報ラボ（ショート）",
        "threshold": 4,
        "posts_per_day": 2.0,
        "target_restock": 6,
    },
    {
        "dir": "space_scripts",
        "label": "宇宙・科学ラボ（ショート）",
        "threshold": 4,
        "posts_per_day": 2.0,
        "target_restock": 6,
    },
    {
        "dir": "space_long_scripts",
        "label": "宇宙・科学ラボ（ロング 16:9）",
        "threshold": 1,
        "posts_per_day": 2.0 / 7.0,
        "target_restock": 2,
    },
    {
        "dir": "mystery_scripts",
        "label": "1分ミステリー探偵局（ショート）",
        "threshold": 4,
        "posts_per_day": 1.0,
        "target_restock": 5,
    },
]


def load_published(scripts_dir: str) -> set[str]:
    pub_file = os.path.join(scripts_dir, "published.json")
    if not os.path.exists(pub_file):
        return set()
    with open(pub_file, "r", encoding="utf-8") as f:
        data = json.load(f)
    return {os.path.basename(p) for p in data.get("published", [])}


def inspect_channels(base_dir: str = ".") -> dict:
    jst = dt.timezone(dt.timedelta(hours=9))
    now_jst = dt.datetime.now(jst).strftime("%Y-%m-%d %H:%M JST")
    results = []
    low_channels = []

    for ch in CHANNELS:
        dpath = os.path.join(base_dir, ch["dir"])
        if not os.path.isdir(dpath):
            continue
        published = load_published(dpath)
        all_files = sorted(
            os.path.basename(p)
            for p in glob.glob(os.path.join(dpath, "*.json"))
            if os.path.basename(p) not in IGNORE_FILES
        )
        remaining = [f for f in all_files if f not in published]
        rem_count = len(remaining)
        days_left = round(rem_count / ch["posts_per_day"], 1) if ch["posts_per_day"] > 0 else None
        is_low = rem_count <= ch["threshold"]

        entry = {
            "dir": ch["dir"],
            "label": ch["label"],
            "total": len(all_files),
            "published": len(published),
            "remaining": rem_count,
            "threshold": ch["threshold"],
            "target_restock": ch["target_restock"],
            "days_left": days_left,
            "is_low": is_low,
            "next_script": remaining[0] if remaining else None,
            "remaining_files": remaining[:10],
        }
        results.append(entry)
        if is_low:
            low_channels.append(entry)

    return {
        "checked_at": now_jst,
        "has_low_stock": len(low_channels) > 0,
        "low_count": len(low_channels),
        "channels": results,
    }


def gh_request(repo: str, token: str, endpoint: str, method: str = "GET", payload: dict | None = None):
    url = f"https://api.github.com/repos/{repo}/{endpoint}"
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "script-stock-monitor",
    }
    data = None
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else None


def format_issue_body(report: dict) -> str:
    lines = [
        f"自動在庫チェック日時: **{report['checked_at']}**",
        "",
        "以下のチャンネルで未公開台本の残数が閾値以下になっています。",
        "",
        "| チャンネル | フォルダ | 残数 | 閾値 | 残り目安 | 補充推奨数 | 次の台本 |",
        "| --- | --- | ---: | ---: | ---: | ---: | --- |",
    ]
    for ch in report["channels"]:
        mark = "⚠️" if ch["is_low"] else "✅"
        days = f"{ch['days_left']}日分" if ch["days_left"] is not None else "-"
        nxt = ch["next_script"] or "**在庫切れ**"
        lines.append(
            f"| {mark} {ch['label']} | `{ch['dir']}` | **{ch['remaining']}** | {ch['threshold']} | {days} | +{ch['target_restock']}本 | `{nxt}` |"
        )

    lines += [
        "",
        "### 補充のしかた",
        "- チャットで **「台本補充して」** と依頼すれば、最新トレンド・既存ルール（ミステリー0秒オープンループ／宇宙実写＆出典／VOICEVOX発音辞書）に沿って自動補充し、必要な **Google Flow / Gemini の動画・画像プロンプト** も合わせてお送りします。",
        "- ※もし GitHub Secrets に `GEMINI_API_KEY` を追加すると、Actions 単体で台本JSONの自動生成・コミットまで完全無人化できます。",
    ]
    return "\n".join(lines)


def sync_github_issue(repo: str, token: str, report: dict) -> None:
    issues = gh_request(repo, token, "issues?state=open&per_page=30") or []
    existing = next((i for i in issues if i.get("title") == ALERT_ISSUE_TITLE), None)

    if report["has_low_stock"]:
        body = format_issue_body(report)
        if existing:
            num = existing["number"]
            gh_request(repo, token, f"issues/{num}", method="PATCH", payload={"body": body})
            print(f"Updated existing alert issue #{num}")
        else:
            created = gh_request(
                repo,
                token,
                "issues",
                method="POST",
                payload={"title": ALERT_ISSUE_TITLE, "body": body},
            )
            print(f"Created alert issue #{created['number']}")
    elif existing:
        num = existing["number"]
        gh_request(
            repo,
            token,
            f"issues/{num}",
            method="PATCH",
            payload={
                "state": "closed",
                "body": f"全チャンネルの台本残数が閾値以上に回復したため、自動クローズしました（{report['checked_at']}）。",
            },
        )
        print(f"Closed resolved alert issue #{num}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-dir", default=".")
    parser.add_argument("--write-status", default="", help="Write JSON status report to this path")
    parser.add_argument("--notify-issue", action="store_true", help="Create/update GitHub Issue when stock is low")
    args = parser.parse_args()

    report = inspect_channels(args.base_dir)
    print(json.dumps(report, ensure_ascii=False, indent=2))

    if args.write_status:
        with open(args.write_status, "w", encoding="utf-8") as f:
            json.dump(report, f, ensure_ascii=False, indent=2)
            f.write("\n")
        print(f"Wrote stock status to {args.write_status}")

    if args.notify_issue:
        repo = os.environ.get("GITHUB_REPOSITORY", "").strip()
        token = os.environ.get("GH_TOKEN", "").strip()
        if not repo or not token:
            print("GITHUB_REPOSITORY or GH_TOKEN not set; skipping issue notification.", file=sys.stderr)
            return
        try:
            sync_github_issue(repo, token, report)
        except urllib.error.HTTPError as e:
            print(f"GitHub API error ({e.code}): {e.read().decode('utf-8', errors='replace')}", file=sys.stderr)
            sys.exit(1)


if __name__ == "__main__":
    main()
