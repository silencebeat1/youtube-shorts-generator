#!/usr/bin/env python3
"""
4チャンネルのYouTube統計を自動取得し、Googleスプレッドシート（GAS Webアプリ）へ送信する。
- 登録者数・総再生数・動画本数：公開 /about ページから取得（OAuth不要で常時動作）
- 総再生時間(h)・平均視聴時間・28日視聴回数：YouTube Analytics API v2（yt-analytics.readonly）から自動取得
"""

import datetime
import json
import os
import re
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
        "start_date": "2026-12-07",
        "handle": "@宇宙科学ラボ-u1h",
        "analytics_token_env": "YOUTUBE_ANALYTICS_TOKEN_SPACE",
    },
    {
        "key": "meritor",
        "name": "Meritor",
        "emoji": "🚗",
        "start_date": "2026-11-26",
        "handle": "@Meritor-d5b",
        "analytics_token_env": "YOUTUBE_ANALYTICS_TOKEN_MERITOR",
    },
    {
        "key": "mystery",
        "name": "1分ミステリー探偵局",
        "emoji": "🔍",
        "start_date": "2026-11-29",
        "handle": "@1分ミステリー探偵局",
        "analytics_token_env": "YOUTUBE_ANALYTICS_TOKEN_MYSTERY",
    },
    {
        "key": "ai_lab",
        "name": "1分AI速報ラボ",
        "emoji": "⚡",
        "start_date": "2026-12-03",
        "handle": "@1分AI速報ラボ",
        "analytics_token_env": "YOUTUBE_ANALYTICS_TOKEN_AI_LAB",
    },
]


def parse_count(text: str) -> int:
    if not text:
        return 0
    s = str(text).replace(",", "").strip()
    m = re.search(r"([0-9]+(?:\.[0-9]+)?)\s*([KkMmBb万億]?)", s)
    if not m:
        return 0
    num = float(m.group(1))
    unit = m.group(2)
    mult = {
        "": 1,
        "K": 1_000,
        "k": 1_000,
        "M": 1_000_000,
        "m": 1_000_000,
        "B": 1_000_000_000,
        "b": 1_000_000_000,
        "万": 10_000,
        "億": 100_000_000,
    }.get(unit, 1)
    return int(round(num * mult))


def find_nested_values(obj, target_keys: set, out: dict) -> None:
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in target_keys and k not in out and isinstance(v, (str, int, float)):
                out[k] = str(v)
            else:
                find_nested_values(v, target_keys, out)
    elif isinstance(obj, list):
        for item in obj:
            find_nested_values(item, target_keys, out)


def fetch_public_channel_stats(handle: str) -> dict:
    encoded = urllib.parse.quote(handle, safe="@-_.")
    url = f"https://www.youtube.com/{encoded}/about"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/131.0.0.0 Safari/537.36"
            ),
            "Accept-Language": "en-US,en;q=0.9",
            "Cookie": "SOCS=CAI; CONSENT=YES+cb",
        },
        method="GET",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        html = resp.read().decode("utf-8", errors="replace")

    found: dict[str, str] = {}

    m = re.search(r"var ytInitialData\s*=\s*(\{.*?\});</script>", html, re.S)
    if m:
        try:
            data = json.loads(m.group(1))
            find_nested_values(
                data,
                {"subscriberCountText", "viewCountText", "videoCountText", "channelId"},
                found,
            )
        except Exception:
            pass

    for key in ("subscriberCountText", "viewCountText", "videoCountText"):
        if key not in found:
            rm = re.search(rf'"{key}"\s*:\s*"([^"]+)"', html)
            if rm:
                found[key] = rm.group(1)

    if "subscriberCountText" not in found:
        rm = re.search(r'"content"\s*:\s*"([0-9.,]+[KkMm万]?\s+subscribers?)"', html)
        if rm:
            found["subscriberCountText"] = rm.group(1)
    if "videoCountText" not in found:
        rm = re.search(r'"content"\s*:\s*"([0-9.,]+[KkMm万]?\s+videos?)"', html)
        if rm:
            found["videoCountText"] = rm.group(1)
    if "viewCountText" not in found:
        rm = re.search(r'"([0-9,]+)\s+views?"', html)
        if rm:
            found["viewCountText"] = rm.group(1)

    subs = parse_count(found.get("subscriberCountText", ""))
    views = parse_count(found.get("viewCountText", ""))
    videos = parse_count(found.get("videoCountText", ""))

    if subs == 0 and views == 0 and videos == 0:
        raise RuntimeError(f"Could not parse stats from {url} (keys={list(found.keys())})")

    return {
        "channel_id": found.get("channelId", ""),
        "subscribers": subs,
        "views": views,
        "videos": videos,
    }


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


def query_yt_analytics(access_token: str, start_date: str, end_date: str) -> dict:
    def _fetch(metrics: str) -> dict:
        params = urllib.parse.urlencode(
            {
                "ids": "channel==MINE",
                "startDate": start_date,
                "endDate": end_date,
                "metrics": metrics,
            }
        )
        url = f"https://youtubeanalytics.googleapis.com/v2/reports?{params}"
        req = urllib.request.Request(
            url,
            headers={"Authorization": f"Bearer {access_token}"},
            method="GET",
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8"))

    has_engaged = True
    try:
        data = _fetch("views,engagedViews,estimatedMinutesWatched,averageViewDuration")
    except urllib.error.HTTPError as e:
        if e.code == 400:
            has_engaged = False
            data = _fetch("views,estimatedMinutesWatched,averageViewDuration")
        else:
            raise

    rows = data.get("rows", [])
    if not rows:
        return {"views": 0, "engaged_views": None, "watch_hours": 0.0, "avg_view_sec": 0}
    row = rows[0]
    if has_engaged and len(row) >= 4:
        views = int(row[0] or 0)
        engaged_views = int(row[1] or 0)
        minutes = float(row[2] or 0.0)
        avg_sec = int(round(float(row[3] or 0.0)))
    else:
        views = int(row[0] or 0)
        engaged_views = None
        minutes = float(row[1] or 0.0)
        avg_sec = int(round(float(row[2] or 0.0)))
    return {
        "views": views,
        "engaged_views": engaged_views,
        "watch_hours": round(minutes / 60.0, 1),
        "avg_view_sec": avg_sec,
    }


def format_mmss(sec: int) -> str:
    if sec <= 0:
        return ""
    m, s = divmod(int(sec), 60)
    return f"{m}:{s:02d}"


def calc_stay_rate(views: int, engaged_views: int | None) -> float | None:
    if engaged_views is None or views <= 0:
        return None
    rate = (engaged_views / views) * 100.0
    return round(min(100.0, max(0.0, rate)), 1)


def fetch_analytics_stats(client_id: str, client_secret: str, refresh_token: str, start_date: str, today_str: str) -> dict:
    token = get_access_token(client_id, client_secret, refresh_token)
    today_dt = datetime.date.fromisoformat(today_str)
    d28_str = (today_dt - datetime.timedelta(days=27)).isoformat()

    total = query_yt_analytics(token, start_date, today_str)
    last28 = query_yt_analytics(token, d28_str, today_str)

    result = {
        "watch_hours": total["watch_hours"],
        "views_28d": last28["views"],
        "avg_view_duration": format_mmss(last28["avg_view_sec"] or total["avg_view_sec"]),
    }

    stay_rate = calc_stay_rate(last28["views"], last28["engaged_views"])
    if stay_rate is None:
        stay_rate = calc_stay_rate(total["views"], total["engaged_views"])
    if stay_rate is not None:
        result["stay_rate"] = stay_rate
        result["engaged_views_28d"] = last28["engaged_views"]

    return result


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
    webapp_url = os.environ.get("STATS_WEBAPP_URL", "").strip()
    client_id = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    client_secret = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()

    now_jst = datetime.datetime.now(JST)
    slot = "朝" if now_jst.hour < 15 else "夜"
    recorded_at = now_jst.strftime("%Y-%m-%d %H:%M")
    date_str = now_jst.strftime("%Y-%m-%d")

    manual_map = {}
    if os.path.exists("latest_manual_metrics.json"):
        try:
            with open("latest_manual_metrics.json", "r", encoding="utf-8") as mf:
                manual_map = json.load(mf).get("channels", {})
        except Exception:
            pass

    records = []
    for ch in CHANNELS:
        try:
            st = fetch_public_channel_stats(ch["handle"])
            mm = manual_map.get(ch["key"], {})
            rec = {
                "key": ch["key"],
                "name": ch["name"],
                "emoji": ch["emoji"],
                "start_date": ch["start_date"],
                "channel_id": st["channel_id"],
                "subscribers": st["subscribers"],
                "views": st["views"],
                "videos": st["videos"],
                "watch_hours": mm.get("watch_hours"),
                "views_28d": mm.get("views_28d"),
                "avg_view_duration": mm.get("avg_view_duration", ""),
                "stay_rate": mm.get("stay_rate"),
                "memo": f"CTR {mm['ctr']}" if mm.get("ctr") else "",
            }

            rt = os.environ.get(ch["analytics_token_env"], "").strip()
            token_src = "analytics"
            if not rt:
                fallback_env = ch["analytics_token_env"].replace("ANALYTICS_TOKEN", "REFRESH_TOKEN")
                rt = os.environ.get(fallback_env, "").strip()
                token_src = "upload-fallback"
            if client_id and client_secret and rt:
                try:
                    an = fetch_analytics_stats(client_id, client_secret, rt, ch["start_date"], date_str)
                    rec.update(an)
                    sr_txt = f", stay={an['stay_rate']}%" if "stay_rate" in an else ""
                    eng_txt = f", eng28d={an['engaged_views_28d']:,}" if an.get("engaged_views_28d") is not None else ""
                    print(
                        f"[OK+AN:{token_src}] {ch['emoji']} {ch['name']}: "
                        f"subs={st['subscribers']:,}, views={st['views']:,}, "
                        f"28d={an['views_28d']:,}{eng_txt}{sr_txt}, "
                        f"hours={an['watch_hours']}h, avg={an['avg_view_duration']}"
                    )
                except urllib.error.HTTPError as ae:
                    body = ae.read().decode("utf-8", errors="replace")[:300]
                    print(f"[WARN-AN:{token_src}] Analytics failed for {ch['name']} ({ae.code}): {body}", file=sys.stderr)
                except Exception as ae:
                    print(f"[WARN-AN:{token_src}] Analytics failed for {ch['name']}: {ae}", file=sys.stderr)
            else:
                print(
                    f"[OK] {ch['emoji']} {ch['name']}: "
                    f"subs={st['subscribers']:,}, views={st['views']:,}, videos={st['videos']}"
                )

            records.append(rec)
        except Exception as e:
            print(f"[WARN] Failed to fetch {ch['name']} ({ch['handle']}): {e}", file=sys.stderr)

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
