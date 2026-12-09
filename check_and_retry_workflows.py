#!/usr/bin/env python3
"""Check today's (JST) GitHub Actions workflow runs for all YouTube channels and optionally retry failed ones."""

import argparse
import datetime
import json
import os
import subprocess
import sys

REPO = os.environ.get("GITHUB_REPOSITORY", "silencebeat1/youtube-shorts-generator")

CHANNELS = [
    {
        "name": "🚗 Meritor Shorts",
        "workflow": "generate_shorts.yml",
        "dir": "scripts",
        "expected_per_day": 2,
    },
    {
        "name": "🚗 Meritor Long (月水金)",
        "workflow": "generate_long_video.yml",
        "dir": "long_scripts",
        "expected_weekdays": [0, 2, 4],  # Mon, Wed, Fri
    },
    {
        "name": "🌌 宇宙・科学ラボ Shorts",
        "workflow": "generate_space_shorts.yml",
        "dir": "space_scripts",
        "expected_per_day": 2,
    },
    {
        "name": "🌌 宇宙・科学ラボ Long (手動)",
        "workflow": "generate_space_long_video.yml",
        "dir": "space_long_scripts",
        "expected_per_day": 0,
    },
    {
        "name": "⚡ 1分AI速報ラボ",
        "workflow": "generate_ai_lab_shorts.yml",
        "dir": "ai_scripts",
        "expected_per_day": 2,
    },
    {
        "name": "🔍 1分ミステリー探偵局",
        "workflow": "generate_mystery_shorts.yml",
        "dir": "mystery_scripts",
        "expected_per_day": 1,
    },
]

JST = datetime.timezone(datetime.timedelta(hours=9))


def gh_json(endpoint: str) -> dict:
    out = subprocess.check_output(["gh", "api", endpoint], text=True)
    return json.loads(out)


def count_remaining_scripts(script_dir: str) -> int | None:
    if not os.path.isdir(script_dir):
        return None
    pub_path = os.path.join(script_dir, "published.json")
    published = set()
    if os.path.exists(pub_path):
        try:
            with open(pub_path, "r", encoding="utf-8") as f:
                published = set(json.load(f).get("published", []))
        except Exception:
            pass
    files = sorted(
        f for f in os.listdir(script_dir)
        if f.endswith(".json") and f != "published.json"
    )
    remaining = [
        f for f in files
        if f"{script_dir}/{f}" not in published and f not in published
    ]
    return len(remaining)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--retry", action="store_true", help="Retry workflows that failed today with no subsequent success")
    parser.add_argument("--max-retries", type=int, default=1, help="Max auto-retries per workflow per day")
    args = parser.parse_args()

    now_jst = datetime.datetime.now(JST)
    today_jst = now_jst.date()
    print(f"=== YouTube Pipeline Status ({now_jst.strftime('%Y-%m-%d %H:%M JST')}) ===")

    any_unrecovered_failure = False

    for ch in CHANNELS:
        wf = ch["workflow"]
        data = gh_json(f"repos/{REPO}/actions/workflows/{wf}/runs?per_page=10")
        runs = data.get("workflow_runs", [])

        today_runs = []
        for r in runs:
            dt = datetime.datetime.fromisoformat(r["created_at"].replace("Z", "+00:00")).astimezone(JST)
            if dt.date() == today_jst:
                today_runs.append((dt, r))

        successes = [r for _, r in today_runs if r.get("conclusion") == "success"]
        in_progress = [r for _, r in today_runs if r.get("status") in ("queued", "in_progress")]
        failures = [r for _, r in today_runs if r.get("conclusion") in ("failure", "timed_out", "cancelled")]

        rem = count_remaining_scripts(ch["dir"])
        rem_str = f" | 在庫: {rem}本" if rem is not None else ""

        if today_runs:
            latest_dt, latest = today_runs[0]
            latest_state = latest.get("conclusion") or latest.get("status")
            print(
                f"{ch['name']}: 本日 {len(today_runs)}回 "
                f"(成功:{len(successes)} / 実行中:{len(in_progress)} / 失敗:{len(failures)}) "
                f"| 最新: {latest_state} @ {latest_dt.strftime('%H:%M')}{rem_str}"
            )
        else:
            print(f"{ch['name']}: 本日実行なし{rem_str}")

        # Retry logic: failed today, not currently running, and fewer successes than failures/expected
        if failures and not in_progress and latest_state in ("failure", "timed_out"):
            # Avoid infinite loop: check how many times it already ran today
            if len(failures) <= args.max_retries:
                if args.retry:
                    print(f"  -> Retrying {wf} via workflow_dispatch...")
                    res = subprocess.run(
                        ["gh", "workflow", "run", wf, "--repo", REPO],
                        capture_output=True, text=True
                    )
                    if res.returncode == 0:
                        print(f"  -> Successfully triggered retry for {wf}!")
                    else:
                        print(f"  -> Retry trigger failed for {wf}: {res.stderr.strip()}")
                        any_unrecovered_failure = True
                else:
                    print(f"  -> Needs retry (run with --retry to trigger {wf})")
                    any_unrecovered_failure = True
            else:
                print(f"  -> Already failed {len(failures)} times today (max_retries={args.max_retries}), skipping auto-retry.")
                any_unrecovered_failure = True

    return 1 if (any_unrecovered_failure and not args.retry) else 0


if __name__ == "__main__":
    sys.exit(main())
