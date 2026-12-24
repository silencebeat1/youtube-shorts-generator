#!/usr/bin/env python3
"""
Direct YouTube Data API v3 uploader (zero third-party pip dependencies).
Exchanges OAuth2 refresh_token for access_token, uploads MP4 via resumable upload,
and optionally sets a custom thumbnail (for 16:9 long videos).
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request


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
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            return body["access_token"]
    except urllib.error.HTTPError as e:
        err = e.read().decode("utf-8", errors="replace")
        print(f"OAuth token exchange failed ({e.code}): {err}", file=sys.stderr)
        sys.exit(1)


def upload_video(
    access_token: str,
    mp4_path: str,
    title: str,
    description: str,
    tags: list,
    category_id: str = "22",
    privacy_status: str = "unlisted",
    publish_at: str = "",
) -> str:
    file_size = os.path.getsize(mp4_path)
    status_obj = {
        "privacyStatus": "private" if publish_at else privacy_status,
        "selfDeclaredMadeForKids": False,
    }
    if publish_at:
        status_obj["publishAt"] = publish_at
    metadata = {
        "snippet": {
            "title": title[:100],
            "description": description[:5000],
            "tags": tags[:30],
            "categoryId": category_id,
            "defaultLanguage": "ja",
        },
        "status": status_obj,
    }

    init_url = (
        "https://www.googleapis.com/upload/youtube/v3/videos"
        "?uploadType=resumable&part=snippet,status"
    )
    init_req = urllib.request.Request(
        init_url,
        data=json.dumps(metadata, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json; charset=UTF-8",
            "X-Upload-Content-Length": str(file_size),
            "X-Upload-Content-Type": "video/mp4",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(init_req, timeout=60) as resp:
            upload_url = resp.headers.get("Location")
    except urllib.error.HTTPError as e:
        err = e.read().decode("utf-8", errors="replace")
        print(f"Resumable upload init failed ({e.code}): {err}", file=sys.stderr)
        sys.exit(1)

    if not upload_url:
        print("No resumable upload Location header returned.", file=sys.stderr)
        sys.exit(1)

    print(f"Uploading {mp4_path} ({file_size / (1024 * 1024):.2f} MB) directly to YouTube...")
    with open(mp4_path, "rb") as fp:
        video_bytes = fp.read()

    put_req = urllib.request.Request(
        upload_url,
        data=video_bytes,
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "video/mp4",
            "Content-Length": str(file_size),
        },
        method="PUT",
    )
    try:
        with urllib.request.urlopen(put_req, timeout=300) as resp:
            result = json.loads(resp.read().decode("utf-8"))
            video_id = result["id"]
            print(f"YouTube upload SUCCESS! Video ID: {video_id}")
            print(f"URL: https://studio.youtube.com/video/{video_id}/edit")
            return video_id
    except urllib.error.HTTPError as e:
        err = e.read().decode("utf-8", errors="replace")
        print(f"Video PUT upload failed ({e.code}): {err}", file=sys.stderr)
        sys.exit(1)


def set_thumbnail(access_token: str, video_id: str, thumb_path: str) -> None:
    if not thumb_path or not os.path.exists(thumb_path):
        return
    with open(thumb_path, "rb") as fp:
        img_bytes = fp.read()
    mime = "image/png" if thumb_path.lower().endswith(".png") else "image/jpeg"
    url = (
        f"https://www.googleapis.com/upload/youtube/v3/thumbnails/set"
        f"?videoId={urllib.parse.quote(video_id)}&uploadType=media"
    )
    req = urllib.request.Request(
        url,
        data=img_bytes,
        headers={
            "Authorization": f"Bearer {access_token}",
            "Content-Type": mime,
            "Content-Length": str(len(img_bytes)),
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            print("Custom thumbnail set SUCCESS!", resp.status)
    except urllib.error.HTTPError as e:
        err = e.read().decode("utf-8", errors="replace")
        # Non-fatal (e.g. Shorts or unverified channel)
        print(f"Warning: thumbnail set skipped ({e.code}): {err}", file=sys.stderr)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--video", required=True, help="Path to MP4 file")
    parser.add_argument("--script", required=True, help="Path to script JSON")
    parser.add_argument("--timeline", default="", help="Optional timeline.json to append chapters")
    parser.add_argument("--thumbnail", default="", help="Optional 16:9 thumbnail PNG/JPG")
    parser.add_argument("--category", default="22", help="YouTube categoryId (2=Autos, 24=Ent, 28=SciTech)")
    parser.add_argument("--privacy", default="unlisted", help="unlisted | private | public")
    parser.add_argument("--publish-at", default="", help="Optional ISO-8601 scheduled publishAt (e.g. 2026-12-24T16:00:00+09:00)")
    parser.add_argument(
        "--save-latest-json",
        default="",
        help="Optional path to save uploaded video ID/URL/title for cross-linking",
    )
    parser.add_argument(
        "--related-long-json",
        default="",
        help="Optional path to latest long video JSON to link inside description",
    )
    args = parser.parse_args()

    client_id = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    client_secret = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()
    refresh_token = os.environ.get("YOUTUBE_REFRESH_TOKEN", "").strip()

    if not (client_id and client_secret and refresh_token):
        print("YouTube API credentials not configured; skipping direct upload.")
        sys.exit(2)

    with open(args.script, "r", encoding="utf-8") as f:
        meta = json.load(f).get("video_meta", {})

    title = meta.get("title", "Untitled Video")
    description = meta.get("description", "")
    tags = meta.get("tags", [])

    if args.related_long_json and os.path.exists(args.related_long_json):
        try:
            with open(args.related_long_json, "r", encoding="utf-8") as rf:
                rel = json.load(rf)
            rel_url = rel.get("url", "").strip()
            rel_title = rel.get("title", "").strip()
            if rel_url:
                banner = (
                    f"\n\n📺 【15分完全版・まとめ特集はこちら】\n"
                    f"{rel_title}\n"
                    f"▶ {rel_url}"
                )
                description = description.rstrip() + banner
        except Exception as e:
            print(f"Warning: could not read related_long_json: {e}", file=sys.stderr)

    if args.timeline and os.path.exists(args.timeline):
        with open(args.timeline, "r", encoding="utf-8") as tf:
            tl = json.load(tf)
        fps = tl.get("meta", {}).get("fps", 30)
        chapters = ["\n\n▼ 目次（チャプター）"]
        seen = set()
        for sc in tl.get("scenes", []):
            badge = sc.get("badge", "")
            if badge and badge not in seen:
                seen.add(badge)
                mm, ss = divmod(int(sc["start_frame"] / fps), 60)
                chapters.append(f"{mm:02d}:{ss:02d} {badge}")
        if len(chapters) > 1:
            description += "\n".join(chapters)

    if (
        "本動画では一部ビジュアル表現にAI生成技術を活用" not in description
        and "独自の教育的コンテンツ" not in description
    ):
        series = str(meta.get("series_header", ""))
        vid_id = str(meta.get("id", ""))
        is_space = ("宇宙" in series) or ("科学" in series) or vid_id.startswith("sp") or ("space_" in args.script)
        if is_space:
            disclosure = (
                "\n\n▼ 制作について\n"
                "本動画では一部ビジュアル表現にAI生成技術を活用していますが、台本構成・数値の検証・独自の比喩表現および映像編集は、"
                "NASA等の公的資料や科学文献をもとに一から調査・制作した教育的コンテンツです。"
            )
        else:
            disclosure = (
                "\n\n▼ 制作について\n"
                "本動画では一部ビジュアル表現にAI生成技術を活用していますが、企画・台本構成・要点整理および映像編集は、"
                "独自に調査・制作したオリジナル解説コンテンツです。"
            )
        description = description.rstrip() + disclosure

    token = get_access_token(client_id, client_secret, refresh_token)
    video_id = upload_video(
        access_token=token,
        mp4_path=args.video,
        title=title,
        description=description,
        tags=tags,
        category_id=args.category,
        privacy_status=args.privacy,
        publish_at=args.publish_at.strip(),
    )
    if args.thumbnail:
        set_thumbnail(token, video_id, args.thumbnail)

    if args.save_latest_json:
        os.makedirs(os.path.dirname(args.save_latest_json) or ".", exist_ok=True)
        with open(args.save_latest_json, "w", encoding="utf-8") as sf:
            json.dump(
                {
                    "video_id": video_id,
                    "url": f"https://youtu.be/{video_id}",
                    "title": title,
                },
                sf,
                ensure_ascii=False,
                indent=2,
            )
        print(f"Saved latest long video info to {args.save_latest_json}")


if __name__ == "__main__":
    main()
