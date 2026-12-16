#!/usr/bin/env python3
"""
4チャンネルのYouTube統計（登録者数・総再生数・動画本数）を
YouTube Data API v3 で自動取得し、Googleスプレッドシート（GAS Webアプリ）へ送信する。
"""

import datetime
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request

JST = datetime.timezone(datetime.timedelta(hours=9))

CHANNELS = [
    {
        "key": "space",
        "name": "宇宙・科学ラボ",
        "emoji": "🌌",
        "start_date": "2026-12-06",
        "token_env": "YOUTUBE_REFRESH_TOKEN_SPACE",
    },
    {
        "key": "meritor",
        "name": "Meritor",
        "emoji": "🚗",
        "start_date": "2026-11-25",
        "token_env": "YOUTUBE_REFRESH_TOKEN_MERITOR",
    },
    {
        "key": "mystery",
        "name": "1分ミステリー探偵局",
        "emoji": "🔍",
        "start_date": "2026-11-28",
        "token_env": "YOUTUBE_REFRESH_TOKEN_MYSTERY",
    },
    {
        "key": "ai_lab",
        "name": "1分AI速報ラボ",
        "emoji": "⚡",
        "start_date": "2026-12-02",
        "token_env": "YOUTUBE_REFRESH_TOKEN_AI_LAB",
    },
]


def get_access_token(client_id: str, client_secret: str, refresh_token: str) -> str:
    data = urllib.parse.urlencode(
        {
            "client_id": client_id,
            "client_secret": client_secret,
            "refresh_token": refresh_token,
            "grant_type": "refresh_token",
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        "https://oauth2.googleapis.com/token",
        data=data,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))["access_token"]


def fetch_channel_stats(access_token: str) -> dict:
    url = "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true"
    req = urllib.request.Request(
        url,
        headers={"Authorization": f"Bearer {access_token}"},
        method="GET",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    items = payload.get("items", [])
    if not items:
        raise RuntimeError("No channel found for this OAuth token.")
    ch = items[0]
    snippet = ch.get("snippet", {})
    stats = ch.get("statistics", {})
    return {
        "channel_id": ch.get("id", ""),
        "title": snippet.get("title", ""),
        "published_at": snippet.get("publishedAt", "")[:10],
        "subscribers": int(stats.get("subscriberCount", 0)),
        "views": int(stats.get("viewCount", 0)),
        "videos": int(stats.get("videoCount", 0)),
    }


def post_to_gas(webapp_url: str, payload: dict) -> str:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        webapp_url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read().decode("utf-8", errors="replace")


def main() -> None:
    client_id = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    client_secret = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()
    webapp_url = os.environ.get("STATS_WEBAPP_URL", "").strip()

    if not (client_id and client_secret):
        print("ERROR: YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET missing.", file=sys.stderr)
        sys.exit(1)

    now_jst = datetime.datetime.now(JST)
    slot = "朝" if now_jst.hour < 15 else "夜"
    recorded_at = now_jst.strftime("%Y-%m-%d %H:%M")
    date_str = now_jst.strftime("%Y-%m-%d")

    records = []
    for ch in CHANNELS:
        rt = os.environ.get(ch["token_env"], "").strip()
        if not rt:
            print(f"[SKIP] {ch['name']} ({ch['token_env']} not set)")
            continue
        try:
            token = get_access_token(client_id, client_secret, rt)
            st = fetch_channel_stats(token)
            rec = {
                "key": ch["key"],
                "name": ch["name"],
                "emoji": ch["emoji"],
                "start_date": ch["start_date"],
                "channel_id": st["channel_id"],
                "youtube_title": st["title"],
                "subscribers": st["subscribers"],
                "views": st["views"],
                "videos": st["videos"],
            }
            records.append(rec)
            print(
                f"[OK] {ch['emoji']} {ch['name']}: "
                f"subs={st['subscribers']:,}, views={st['views']:,}, videos={st['videos']}"
            )
        except Exception as e:
            print(f"[WARN] Failed to fetch {ch['name']}: {e}", file=sys.stderr)

    if not records:
        print("ERROR: No channel stats could be fetched.", file=sys.stderr)
        sys.exit(1)

    payload = {
        "action": "log_stats",
        "recorded_at": recorded_at,
        "date": date_str,
        "slot": slot,
        "channels": records,
    }

    if webapp_url:
        try:
            resp_text = post_to_gas(webapp_url, payload)
            print("GAS response:", resp_text[:300])
        except urllib.error.HTTPError as e:
            err = e.read().decode("utf-8", errors="replace")
            print(f"ERROR: GAS POST failed ({e.code}): {err}", file=sys.stderr)
            sys.exit(1)
    else:
        print("INFO: STATS_WEBAPP_URL not set yet. Dry-run JSON:")
        print(json.dumps(payload, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
