# YouTube Shorts 自動生成パイプライン（VOICEVOX + Remotion + Google Drive）

スタッドレスタイヤの「新品時 vs 経年劣化時の違い」と「夏まで履き潰すメリット・デメリット」をテーマにした、メーカー名なし・YouTube収益化規約配慮型の縦型ショート動画（1080×1920・30fps）生成プロジェクトです。

## 特徴
- **完全無料構成**：VOICEVOX（話者ID `52`: 雀松朱司・ノーマル）＋ Remotion ＋ FFmpeg ＋ Google Drive
- **収益化規約配慮**：
  - 単なる文字スライドではなく、3D断面イラスト・ゴム硬度メーター・残り溝50%比較ゲージ・メリット/デメリットカードをアニメーション描画
  - 特定メーカー名を出さず一般的な構造解説として構成
  - `VOICEVOX:雀松朱司` のクレジット表記と免責注記を動画内および `out/youtube_metadata.txt` に自動出力
  - YouTube Shorts の右側・下部 UI を避けたセーフゾーン設計

## 使い方（ローカルPC）

### 1. 事前準備（初回のみ）
- [VOICEVOX](https://voicevox.hiroshiba.jp/) を起動しておく（デフォルト `http://localhost:50021`）
- Node.js 18+ / Python 3.10+ を用意し、依存パッケージをインストール：

```bash
npm install
```

### 2. 音声とタイムライン生成（VOICEVOX: 雀松朱司）
```bash
npm run voice
```
※ VOICEVOX を起動せずにレイアウトだけ確認したい場合は `npm run voice:mock` で仮音声を生成できます。

### 3. プレビュー確認（任意）
```bash
npm run studio
```

### 4. MP4 動画書き出し
```bash
npm run render
```
`out/studless_tire_shorts.mp4` と投稿用テキスト `out/youtube_metadata.txt` が生成されます。

### 5. Google Drive へ自動保存
Google Drive for Desktop の同期フォルダを指定して保存する場合：
```bash
# macOS / Linux
GOOGLE_DRIVE_LOCAL_DIR="$HOME/Google Drive/マイドライブ/YouTube_Shorts" npm run upload

# Windows (PowerShell)
$env:GOOGLE_DRIVE_LOCAL_DIR="G:\マイドライブ\YouTube_Shorts"; npm run upload
```

一気通貫で実行する場合：
```bash
npm run build:all
```
