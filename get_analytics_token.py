#!/usr/bin/env python3
"""
4チャンネル分の YouTube Analytics API 読み取り用リフレッシュトークンを発行する補助スクリプト。
標準ライブラリのみで動作するため、追加の pip install は不要です。

使い方:
  1. ローカルPC（ブラウザが使える環境）で実行:
       python3 get_analytics_token.py
     特定チャンネルのみ発行する場合:
       python3 get_analytics_token.py --channel space
  2. 環境変数 YOUTUBE_CLIENT_ID / YOUTUBE_CLIENT_SECRET が未設定なら対話入力を求めます。
  3. チャンネルごとにブラウザが開くので、該当のチャンネル（ブランドアカウント）を選んで許可してください。
  4. 最後に表示されるトークンを GitHub Secrets に登録します:
       - YOUTUBE_ANALYTICS_TOKEN_SPACE
       - YOUTUBE_ANALYTICS_TOKEN_MERITOR
       - YOUTUBE_ANALYTICS_TOKEN_MYSTERY
       - YOUTUBE_ANALYTICS_TOKEN_AI_LAB
"""

from __future__ import annotations

import argparse
import getpass
import http.server
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
import webbrowser

SCOPES = [
    "https://www.googleapis.com/auth/yt-analytics.readonly",
    "https://www.googleapis.com/auth/youtube.readonly",
]

TARGETS = [
    ("space", "宇宙・科学ラボ", "YOUTUBE_ANALYTICS_TOKEN_SPACE"),
    ("meritor", "Meritor", "YOUTUBE_ANALYTICS_TOKEN_MERITOR"),
    ("mystery", "1分ミステリー探偵局", "YOUTUBE_ANALYTICS_TOKEN_MYSTERY"),
    ("ai_lab", "1分AI速報ラボ", "YOUTUBE_ANALYTICS_TOKEN_AI_LAB"),
]


class _OAuthCallbackHandler(http.server.BaseHTTPRequestHandler):
    auth_code: str | None = None
    auth_error: str | None = None

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        qs = urllib.parse.parse_qs(parsed.query)
        if "code" in qs:
            self.__class__.auth_code = qs["code"][0]
            body = (
                "<html><meta charset='utf-8'><body style='font-family:sans-serif;padding:24px'>"
                "<h2>認証が完了しました</h2>"
                "<p>このタブを閉じてターミナルに戻ってください。</p>"
                "</body></html>"
            )
            status = 200
        elif "error" in qs:
            self.__class__.auth_error = qs["error"][0]
            body = (
                f"<html><meta charset='utf-8'><body style='font-family:sans-serif;padding:24px'>"
                f"<h2>認証エラー: {qs['error'][0]}</h2>"
                f"<p>ターミナルに戻って確認してください。</p></body></html>"
            )
            status = 400
        else:
            self.send_response(204)
            self.end_headers()
            return

        data = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format: str, *args) -> None:
        # ターミナルを見やすく保つためアクセスログは抑制
        return


def wait_for_auth_code(port: int) -> tuple[str | None, str | None]:
    _OAuthCallbackHandler.auth_code = None
    _OAuthCallbackHandler.auth_error = None
    with http.server.HTTPServer(("127.0.0.1", port), _OAuthCallbackHandler) as httpd:
        httpd.timeout = 1
        while _OAuthCallbackHandler.auth_code is None and _OAuthCallbackHandler.auth_error is None:
            httpd.handle_request()
    return _OAuthCallbackHandler.auth_code, _OAuthCallbackHandler.auth_error


def exchange_code(client_id: str, client_secret: str, code: str, redirect_uri: str) -> dict:
    payload = urllib.parse.urlencode(
        {
            "client_id": client_id,
            "client_secret": client_secret,
            "code": code,
            "grant_type": "authorization_code",
            "redirect_uri": redirect_uri,
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        "https://oauth2.googleapis.com/token",
        data=payload,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_authorized_channel_name(access_token: str) -> str:
    url = "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true"
    req = urllib.request.Request(
        url,
        headers={"Authorization": f"Bearer {access_token}"},
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        items = data.get("items", [])
        if items:
            return items[0].get("snippet", {}).get("title", "（不明）")
    except Exception:
        pass
    return "（取得できませんでした）"


def authorize_one(client_id: str, client_secret: str, port: int, label: str, secret_name: str) -> tuple[str, str] | None:
    redirect_uri = f"http://127.0.0.1:{port}/"
    auth_params = urllib.parse.urlencode(
        {
            "client_id": client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": " ".join(SCOPES),
            "access_type": "offline",
            "prompt": "consent select_account",
        }
    )
    auth_url = f"https://accounts.google.com/o/oauth2/v2/auth?{auth_params}"

    print("\n" + "=" * 64)
    print(f"対象: {label}  ->  Secret名: {secret_name}")
    print("=" * 64)
    print("ブラウザで以下のアカウントを選択して「許可」してください:")
    print(f"  {label}")
    print("\n自動でブラウザが開かない場合は、以下のURLを手動で開いてください:")
    print(auth_url)

    try:
        webbrowser.open(auth_url)
    except Exception:
        pass

    print(f"\nコールバック待機中 ({redirect_uri}) ...")
    code, err = wait_for_auth_code(port)
    if err or not code:
        print(f"[ERROR] 認証に失敗しました: {err}", file=sys.stderr)
        return None

    try:
        token_data = exchange_code(client_id, client_secret, code, redirect_uri)
    except urllib.error.HTTPError as e:
        detail = e.read().decode("utf-8", errors="replace")
        print(f"[ERROR] トークン交換に失敗しました ({e.code}): {detail}", file=sys.stderr)
        return None

    refresh_token = token_data.get("refresh_token")
    access_token = token_data.get("access_token", "")
    if not refresh_token:
        print(
            "[ERROR] refresh_token が返りませんでした。"
            "Google アカウントの「サードパーティ製のアプリとサービス」でアクセス権を一度削除してから再実行してください。",
            file=sys.stderr,
        )
        return None

    ch_title = fetch_authorized_channel_name(access_token) if access_token else "（不明）"
    print(f"[OK] 認証されたチャンネル名: {ch_title}")
    print(f"     {secret_name} = {refresh_token}")
    return ch_title, refresh_token


def main() -> None:
    parser = argparse.ArgumentParser(description="YouTube Analytics 読み取り用 refresh_token 発行ツール")
    parser.add_argument(
        "--channel",
        choices=[k for k, _, _ in TARGETS],
        help="特定の1チャンネルだけ発行する場合に指定",
    )
    parser.add_argument("--port", type=int, default=8080, help="ローカルコールバック用ポート (デフォルト: 8080)")
    parser.add_argument(
        "--upload-secrets",
        action="store_true",
        help="発行したトークンを gh CLI で GitHub Secrets へ自動登録する（コピペ不要）",
    )
    args = parser.parse_args()

    client_id = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
    client_secret = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()

    if not client_id:
        client_id = input("YOUTUBE_CLIENT_ID を入力: ").strip()
    if not client_secret:
        client_secret = getpass.getpass("YOUTUBE_CLIENT_SECRET を入力（非表示）: ").strip()

    if not client_id or not client_secret:
        print("ERROR: YOUTUBE_CLIENT_ID と YOUTUBE_CLIENT_SECRET は必須です。", file=sys.stderr)
        sys.exit(1)

    selected = [t for t in TARGETS if not args.channel or t[0] == args.channel]
    results: list[tuple[str, str, str, str]] = []

    for key, label, secret_name in selected:
        if len(selected) > 1:
            input(f"\nEnter を押すと「{label}」({secret_name}) の認証を開始します...")
        res = authorize_one(client_id, client_secret, args.port, label, secret_name)
        if res:
            ch_title, rt = res
            results.append((label, ch_title, secret_name, rt))

    if not results:
        print("\n発行できたトークンはありませんでした。", file=sys.stderr)
        sys.exit(1)

    if args.upload_secrets:
        import subprocess

        print("\n" + "=" * 64)
        print("GitHub Secrets へ自動登録しています...")
        print("=" * 64)
        for label, ch_title, secret_name, rt in results:
            proc = subprocess.run(
                ["gh", "secret", "set", secret_name, "-R", "silencebeat1/youtube-shorts-generator"],
                input=rt,
                text=True,
                capture_output=True,
            )
            if proc.returncode == 0:
                print(f"[OK] {secret_name} を登録しました（{ch_title}）")
            else:
                print(f"[ERROR] {secret_name} の登録に失敗: {proc.stderr.strip()}", file=sys.stderr)
        print("\n完了です！ダッシュボードの「⚡ 最新取得」を押せば自動反映されます。")
        return

    print("\n" + "#" * 64)
    print("発行結果まとめ（GitHub Secrets に登録してください）")
    print("#" * 64)
    for label, ch_title, secret_name, rt in results:
        print(f"\n# {label} (認証チャンネル: {ch_title})")
        print(f"{secret_name}={rt}")

    print("\n※ gh CLI を使う場合、次回は --upload-secrets を付けると自動登録できます:")
    print("  python3 get_analytics_token.py --upload-secrets")

    print("\n※ トークンは秘密情報です。Git にコミットしたりチャットに貼ったりしないでください。")


if __name__ == "__main__":
    main()
