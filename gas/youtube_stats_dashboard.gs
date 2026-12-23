/**
 * 4チャンネル YouTube 成長ダッシュボード & 日次自動記録 GAS
 *
 * 使い方：
 * 1. 新しい Google スプレッドシートを作成
 * 2. メニュー「拡張機能」→「Apps Script」を開く
 * 3. このコードをまるごと貼り付けて保存（Ctrl+S）
 * 4. 右上「デプロイ」→「新しいデプロイ」→ 種類「ウェブアプリ」
 *    - 実行するユーザー：自分
 *    - アクセスできるユーザー：全員
 * 5. 発行されたURLをスマホのChromeで開き「ホーム画面に追加」で簡易アプリ化！
 */

const SHEET_SETTINGS = '設定';
const SHEET_LOG = '日次ログ';

const DEFAULT_CHANNELS = [
  ['space', '宇宙・科学ラボ', '🌌', '2026-12-06', 1000, 4000],
  ['meritor', 'Meritor', '🚗', '2026-11-25', 1000, 4000],
  ['mystery', '1分ミステリー探偵局', '🔍', '2026-11-28', 1000, 4000],
  ['ai_lab', '1分AI速報ラボ', '⚡', '2026-12-02', 1000, 4000],
];

function ensureSheets_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let setSheet = ss.getSheetByName(SHEET_SETTINGS);
  if (!setSheet) {
    setSheet = ss.insertSheet(SHEET_SETTINGS);
    setSheet.appendRow(['キー', 'チャンネル名', 'アイコン', '開始日', '目標登録者', '目標再生時間(h)']);
    DEFAULT_CHANNELS.forEach((row) => setSheet.appendRow(row));
    setSheet.setFrozenRows(1);
    setSheet.getRange('A1:F1').setBackground('#0f172a').setFontColor('#ffffff').setFontWeight('bold');
  }

  let logSheet = ss.getSheetByName(SHEET_LOG);
  if (!logSheet) {
    logSheet = ss.insertSheet(SHEET_LOG);
    logSheet.appendRow([
      '記録日時(JST)',
      '日付',
      '時間帯',
      'キー',
      'チャンネル名',
      '経過日数',
      '登録者数',
      '登録者(前回比)',
      '総再生数',
      '再生数(前回比)',
      '動画本数',
      '視聴継続率(%)',
      '離脱率(%)',
      '総再生時間(h)',
      'メモ',
    ]);
    logSheet.setFrozenRows(1);
    logSheet.getRange('A1:O1').setBackground('#0f172a').setFontColor('#ffffff').setFontWeight('bold');
  }

  return { setSheet, logSheet };
}

function getSettingsMap_(setSheet) {
  const vals = setSheet.getDataRange().getValues();
  const map = {};
  for (let i = 1; i < vals.length; i++) {
    const key = String(vals[i][0] || '').trim();
    if (!key) continue;
    let startDate = vals[i][3];
    if (startDate instanceof Date) {
      startDate = Utilities.formatDate(startDate, 'Asia/Tokyo', 'yyyy-MM-dd');
    } else {
      startDate = String(startDate || '').trim();
    }
    map[key] = {
      key,
      name: String(vals[i][1] || key),
      emoji: String(vals[i][2] || '📺'),
      start_date: startDate,
      goal_subs: Number(vals[i][4] || 1000),
      goal_hours: Number(vals[i][5] || 4000),
    };
  }
  return map;
}

function calcElapsedDays_(startDateStr, currentDateStr) {
  if (!startDateStr || !currentDateStr) return '';
  const s = new Date(startDateStr + 'T00:00:00+09:00');
  const c = new Date(currentDateStr + 'T00:00:00+09:00');
  if (isNaN(s.getTime()) || isNaN(c.getTime())) return '';
  return Math.max(1, Math.floor((c.getTime() - s.getTime()) / 86400000) + 1);
}

function getLatestRowsByKey_(logSheet) {
  const vals = logSheet.getDataRange().getValues();
  const latest = {};
  for (let i = 1; i < vals.length; i++) {
    const row = vals[i];
    const key = String(row[3] || '').trim();
    if (!key) continue;
    latest[key] = {
      rowIndex: i + 1,
      recorded_at: row[0] instanceof Date ? Utilities.formatDate(row[0], 'Asia/Tokyo', 'yyyy-MM-dd HH:mm') : String(row[0]),
      date: row[1] instanceof Date ? Utilities.formatDate(row[1], 'Asia/Tokyo', 'yyyy-MM-dd') : String(row[1]),
      slot: String(row[2] || ''),
      key,
      name: String(row[4] || ''),
      elapsed_days: Number(row[5] || 0),
      subscribers: Number(row[6] || 0),
      sub_delta: Number(row[7] || 0),
      views: Number(row[8] || 0),
      view_delta: Number(row[9] || 0),
      videos: Number(row[10] || 0),
      stay_rate: row[11] === '' ? null : Number(row[11]),
      swipe_rate: row[12] === '' ? null : Number(row[12]),
      watch_hours: row[13] === '' ? null : Number(row[13]),
      memo: String(row[14] || ''),
    };
  }
  return latest;
}

function doPost(e) {
  try {
    const { setSheet, logSheet } = ensureSheets_();
    const payload = JSON.parse(e.postData.contents || '{}');

    if (payload.action === 'log_stats') {
      const settings = getSettingsMap_(setSheet);
      const prev = getLatestRowsByKey_(logSheet);
      const recordedAt = payload.recorded_at || Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm');
      const dateStr = payload.date || Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd');
      const slot = payload.slot || (new Date().getHours() < 15 ? '朝' : '夜');

      const channels = payload.channels || [];
      channels.forEach((ch) => {
        const cfg = settings[ch.key] || {
          key: ch.key,
          name: ch.name || ch.key,
          start_date: ch.start_date || '',
        };
        const p = prev[ch.key];
        const subDelta = p ? Number(ch.subscribers) - p.subscribers : 0;
        const viewDelta = p ? Number(ch.views) - p.views : 0;
        const elapsed = calcElapsedDays_(cfg.start_date, dateStr);
        const stayRate =
          ch.stay_rate !== undefined && ch.stay_rate !== null
            ? Number(ch.stay_rate)
            : p && p.stay_rate !== null
              ? p.stay_rate
              : '';
        const swipeRate =
          stayRate !== '' && !isNaN(Number(stayRate))
            ? Math.round((100 - Number(stayRate)) * 10) / 10
            : p && p.swipe_rate !== null
              ? p.swipe_rate
              : '';
        const watchHours =
          ch.watch_hours !== undefined && ch.watch_hours !== null
            ? Number(ch.watch_hours)
            : p && p.watch_hours !== null
              ? p.watch_hours
              : '';
        const views28d = ch.views_28d !== undefined && ch.views_28d !== null ? Number(ch.views_28d) : '';
        const avgViewDuration = ch.avg_view_duration ? String(ch.avg_view_duration) : '';
        const memo = ch.memo ? String(ch.memo) : '';

        logSheet.appendRow([
          recordedAt,
          dateStr,
          slot,
          ch.key,
          cfg.name,
          elapsed,
          Number(ch.subscribers || 0),
          subDelta,
          Number(ch.views || 0),
          viewDelta,
          Number(ch.videos || 0),
          stayRate,
          swipeRate,
          watchHours,
          memo,
          views28d,
          avgViewDuration,
        ]);
      });

      return ContentService.createTextOutput(
        JSON.stringify({ ok: true, logged: channels.length, recorded_at: recordedAt })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'Unknown action' })).setMimeType(
      ContentService.MimeType.JSON
    );
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) })).setMimeType(
      ContentService.MimeType.JSON
    );
  }
}

/**
 * スマホ画面から「視聴継続率(%)・総再生時間(h)・メモ」を最新行へワンタップ保存
 */
function saveManualMetrics(key, stayRateStr, watchHoursStr, memo) {
  const { setSheet, logSheet } = ensureSheets_();
  const latest = getLatestRowsByKey_(logSheet);
  const stay = stayRateStr !== '' && stayRateStr !== null ? Number(stayRateStr) : null;
  const swipe = stay !== null && !isNaN(stay) ? Math.round((100 - stay) * 10) / 10 : '';
  const hours = watchHoursStr !== '' && watchHoursStr !== null ? Number(watchHoursStr) : null;

  if (latest[key]) {
    const r = latest[key].rowIndex;
    if (stay !== null && !isNaN(stay)) {
      logSheet.getRange(r, 12).setValue(stay);
      logSheet.getRange(r, 13).setValue(swipe);
    }
    if (hours !== null && !isNaN(hours)) {
      logSheet.getRange(r, 14).setValue(hours);
    }
    if (memo) {
      logSheet.getRange(r, 15).setValue(memo);
    }
  } else {
    const settings = getSettingsMap_(setSheet);
    const cfg = settings[key] || { name: key, start_date: '' };
    const now = new Date();
    const recordedAt = Utilities.formatDate(now, 'Asia/Tokyo', 'yyyy-MM-dd HH:mm');
    const dateStr = Utilities.formatDate(now, 'Asia/Tokyo', 'yyyy-MM-dd');
    const slot = now.getHours() < 15 ? '朝' : '夜';
    logSheet.appendRow([
      recordedAt,
      dateStr,
      slot,
      key,
      cfg.name,
      calcElapsedDays_(cfg.start_date, dateStr),
      0,
      0,
      0,
      0,
      0,
      stay !== null && !isNaN(stay) ? stay : '',
      swipe,
      hours !== null && !isNaN(hours) ? hours : '',
      memo || '',
    ]);
  }
  return getDashboardData();
}

function getDashboardData() {
  const { setSheet, logSheet } = ensureSheets_();
  const settings = getSettingsMap_(setSheet);
  const vals = logSheet.getDataRange().getValues();

  const historyByKey = {};
  const latestByKey = {};
  let lastUpdated = '未取得';

  for (let i = 1; i < vals.length; i++) {
    const row = vals[i];
    const key = String(row[3] || '').trim();
    if (!key) continue;
    const recAt = row[0] instanceof Date ? Utilities.formatDate(row[0], 'Asia/Tokyo', 'MM/dd HH:mm') : String(row[0]);
    const dateStr = row[1] instanceof Date ? Utilities.formatDate(row[1], 'Asia/Tokyo', 'yyyy-MM-dd') : String(row[1]);
    lastUpdated = recAt;

    const item = {
      recorded_at: recAt,
      date: dateStr,
      slot: String(row[2] || ''),
      elapsed_days: Number(row[5] || 0),
      subscribers: Number(row[6] || 0),
      sub_delta: Number(row[7] || 0),
      views: Number(row[8] || 0),
      view_delta: Number(row[9] || 0),
      videos: Number(row[10] || 0),
      stay_rate: row[11] === '' ? null : Number(row[11]),
      swipe_rate: row[12] === '' ? null : Number(row[12]),
      watch_hours: row[13] === '' ? null : Number(row[13]),
      memo: String(row[14] || ''),
      views_28d: row.length > 15 && row[15] !== '' ? Number(row[15]) : null,
      avg_view_duration: row.length > 16 ? String(row[16] || '') : '',
    };
    if (!historyByKey[key]) historyByKey[key] = [];
    historyByKey[key].push(item);
    latestByKey[key] = item;
  }

  const todayStr = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd');
  const cards = Object.keys(settings).map((key) => {
    const cfg = settings[key];
    const allHist = historyByKey[key] || [];
    const lat = latestByKey[key]
      ? Object.assign({}, latestByKey[key])
      : {
          recorded_at: '-',
          date: todayStr,
          elapsed_days: calcElapsedDays_(cfg.start_date, todayStr),
          subscribers: 0,
          sub_delta: 0,
          views: 0,
          view_delta: 0,
          videos: 0,
          stay_rate: null,
          swipe_rate: null,
          watch_hours: null,
          memo: '',
          views_28d: null,
          avg_view_duration: '',
        };

    // 前日比（最新行の日付より前の最新日＝前日の最終記録との差分）
    let prevDay = null;
    for (let i = allHist.length - 1; i >= 0; i--) {
      if (allHist[i].date && lat.date && allHist[i].date < lat.date) {
        prevDay = allHist[i];
        break;
      }
    }
    if (prevDay) {
      lat.sub_delta = Number(lat.subscribers || 0) - Number(prevDay.subscribers || 0);
      lat.view_delta = Number(lat.views || 0) - Number(prevDay.views || 0);
    }

    const hist = allHist.slice(-14);
    return {
      key: cfg.key,
      name: cfg.name,
      emoji: cfg.emoji,
      start_date: cfg.start_date,
      goal_subs: cfg.goal_subs,
      goal_hours: cfg.goal_hours,
      latest: lat,
      history: hist,
    };
  });

  const totals = cards.reduce(
    (acc, c) => {
      acc.subscribers += c.latest.subscribers || 0;
      acc.views += c.latest.views || 0;
      acc.sub_delta += c.latest.sub_delta || 0;
      acc.view_delta += c.latest.view_delta || 0;
      return acc;
    },
    { subscribers: 0, views: 0, sub_delta: 0, view_delta: 0 }
  );

  return { lastUpdated, totals, cards };
}

const FAVICON_URL =
  'https://raw.githubusercontent.com/silencebeat1/youtube-shorts-generator/main/public/images/dashboard_favicon.png';

const GH_REPO = 'silencebeat1/youtube-shorts-generator';
const GH_WORKFLOW_FILE = 'daily_stats_sync.yml';
const GH_REF = 'main';
const SYNC_COOLDOWN_SEC = 60;

/**
 * GitHub Actions (daily_stats_sync.yml) を workflow_dispatch で即時起動する。
 * Apps Script の「プロジェクトの設定」→「スクリプト プロパティ」に
 * キー: GH_TOKEN（Actions: Read and write 権限の Fine-grained PAT）を設定しておく。
 */
function triggerGithubStatsSync_() {
  const token = PropertiesService.getScriptProperties().getProperty('GH_TOKEN');
  if (!token) {
    return {
      ok: false,
      error: 'GAS のスクリプト プロパティに GH_TOKEN が未設定です。',
    };
  }

  const cache = CacheService.getScriptCache();
  if (cache.get('stats_sync_cooldown')) {
    return {
      ok: true,
      triggered: false,
      cooldown: true,
      message: '直前に同期を開始済みです。反映まで少しお待ちください。',
    };
  }

  const url =
    'https://api.github.com/repos/' +
    GH_REPO +
    '/actions/workflows/' +
    GH_WORKFLOW_FILE +
    '/dispatches';

  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'yt-dashboard-gas',
    },
    payload: JSON.stringify({ ref: GH_REF }),
    muteHttpExceptions: true,
  });

  const code = res.getResponseCode();
  if (code === 204) {
    cache.put('stats_sync_cooldown', '1', SYNC_COOLDOWN_SEC);
    return {
      ok: true,
      triggered: true,
      message: 'YouTube最新データの取得を開始しました（約1分で反映）',
    };
  }

  return {
    ok: false,
    status: code,
    error: 'GitHub API エラー (' + code + '): ' + res.getContentText().slice(0, 200),
  };
}

function triggerSyncNow() {
  return triggerGithubStatsSync_();
}

function doGet(e) {
  ensureSheets_();
  if (e && e.parameter && e.parameter.action === 'sync') {
    return ContentService.createTextOutput(JSON.stringify(triggerGithubStatsSync_())).setMimeType(
      ContentService.MimeType.JSON
    );
  }
  if (e && e.parameter && e.parameter.format === 'json') {
    return ContentService.createTextOutput(JSON.stringify(getDashboardData())).setMimeType(
      ContentService.MimeType.JSON
    );
  }
  const html = HtmlService.createHtmlOutput(buildHtml_())
    .setTitle('YouTube 4ch 成長ダッシュボード')
    .setFaviconUrl(FAVICON_URL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no');
  return html;
}

function buildHtml_() {
  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="theme-color" content="#0b1120">
<link rel="icon" type="image/png" href="${FAVICON_URL}">
<link rel="apple-touch-icon" href="${FAVICON_URL}">
<style>
  :root {
    --bg: #0b1120;
    --card: #111827;
    --border: #1f2937;
    --text: #f8fafc;
    --muted: #94a3b8;
    --accent: #38bdf8;
    --green: #34d399;
    --amber: #fbbf24;
    --red: #f87171;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: var(--bg);
    color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, "Hiragino Sans", "Noto Sans JP", sans-serif;
    padding: 14px 12px 40px;
    max-width: 520px;
    margin: 0 auto;
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }
  h1 { font-size: 18px; font-weight: 800; letter-spacing: 0.3px; }
  .updated { font-size: 11px; color: var(--muted); }
  .summary {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin-bottom: 14px;
  }
  .sum-box {
    background: linear-gradient(135deg, #172554, #0f172a);
    border: 1px solid #1e3a8a;
    border-radius: 14px;
    padding: 12px;
  }
  .sum-label { font-size: 11px; color: #93c5fd; margin-bottom: 4px; }
  .sum-val { font-size: 22px; font-weight: 900; }
  .delta { font-size: 12px; font-weight: 700; color: var(--green); margin-left: 6px; }
  .card {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 14px;
    margin-bottom: 12px;
  }
  .card-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
  }
  .ch-title { font-size: 16px; font-weight: 800; }
  .day-badge {
    font-size: 11px;
    font-weight: 700;
    background: #1e293b;
    color: #cbd5e1;
    padding: 4px 9px;
    border-radius: 999px;
  }
  .metrics {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin-bottom: 10px;
  }
  .m-box {
    background: #0f172a;
    border-radius: 10px;
    padding: 8px;
  }
  .m-label { font-size: 10px; color: var(--muted); }
  .m-val { font-size: 16px; font-weight: 800; margin-top: 2px; }
  .m-delta { font-size: 11px; color: var(--green); font-weight: 700; }
  .bar-wrap { margin: 8px 0; }
  .bar-labels {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    margin-bottom: 4px;
  }
  .bar-track {
    height: 10px;
    background: #334155;
    border-radius: 999px;
    overflow: hidden;
    display: flex;
  }
  .bar-stay { background: linear-gradient(90deg, #38bdf8, #34d399); height: 100%; }
  .bar-swipe { background: #ef4444; height: 100%; opacity: 0.75; }
  .spark { width: 100%; height: 42px; margin-top: 6px; }
  .edit-row {
    display: flex;
    gap: 6px;
    margin-top: 10px;
    padding-top: 10px;
    border-top: 1px solid #1f2937;
  }
  .edit-row input {
    width: 100%;
    background: #0f172a;
    border: 1px solid #334155;
    color: var(--text);
    border-radius: 8px;
    padding: 7px 8px;
    font-size: 13px;
  }
  .btn {
    background: #2563eb;
    color: #fff;
    border: none;
    border-radius: 8px;
    padding: 7px 12px;
    font-size: 12px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }
  .btn:disabled { opacity: 0.5; }
  .toast {
    position: fixed;
    bottom: 18px;
    left: 50%;
    transform: translateX(-50%);
    background: #10b981;
    color: #022c22;
    font-weight: 800;
    font-size: 13px;
    padding: 9px 18px;
    border-radius: 999px;
    display: none;
    box-shadow: 0 8px 24px rgba(0,0,0,0.45);
  }
</style>
</head>
<body>
  <header>
    <h1>📊 YouTube 4ch 管理</h1>
    <div class="updated" id="updated">読み込み中...</div>
  </header>

  <div class="summary" id="summary"></div>
  <div id="cards"></div>
  <div class="toast" id="toast">保存しました！</div>

<script>
  function fmt(n) { return Number(n || 0).toLocaleString('ja-JP'); }
  function fmtDelta(n) {
    const v = Number(n || 0);
    if (v > 0) return '+' + fmt(v);
    if (v < 0) return fmt(v);
    return '±0';
  }
  function makeSparkline(hist) {
    if (!hist || hist.length < 2) return '';
    const vals = hist.map(h => h.views);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = Math.max(1, max - min);
    const w = 300, h = 40;
    const pts = vals.map((v, i) => {
      const x = (i / (vals.length - 1)) * w;
      const y = h - 4 - ((v - min) / span) * (h - 8);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    return '<svg class="spark" viewBox="0 0 300 40" preserveAspectRatio="none">' +
      '<polyline fill="none" stroke="#38bdf8" stroke-width="2.5" points="' + pts + '" />' +
      '</svg>';
  }

  function render(data) {
    document.getElementById('updated').textContent = '最終更新: ' + data.lastUpdated;
    document.getElementById('summary').innerHTML =
      '<div class="sum-box"><div class="sum-label">4ch 合計登録者</div><div class="sum-val">' +
      fmt(data.totals.subscribers) + '<span class="delta">' + fmtDelta(data.totals.sub_delta) + '</span></div></div>' +
      '<div class="sum-box"><div class="sum-label">4ch 合計再生数</div><div class="sum-val">' +
      fmt(data.totals.views) + '<span class="delta">' + fmtDelta(data.totals.view_delta) + '</span></div></div>';

    const wrap = document.getElementById('cards');
    wrap.innerHTML = data.cards.map(c => {
      const l = c.latest;
      const stay = l.stay_rate !== null ? l.stay_rate : null;
      const swipe = l.swipe_rate !== null ? l.swipe_rate : null;
      const stayPct = stay !== null ? Math.min(100, Math.max(0, stay)) : 0;
      const hoursText = l.watch_hours !== null ? l.watch_hours + 'h / ' + c.goal_hours + 'h' : '未入力';

      return '<div class="card">' +
        '<div class="card-head">' +
          '<div class="ch-title">' + c.emoji + ' ' + c.name + '</div>' +
          '<div class="day-badge">' + (l.elapsed_days || '-') + '日目（' + (c.start_date || '-') + '〜）</div>' +
        '</div>' +
        '<div class="metrics">' +
          '<div class="m-box"><div class="m-label">登録者</div><div class="m-val">' + fmt(l.subscribers) + '</div><div class="m-delta">' + fmtDelta(l.sub_delta) + '</div></div>' +
          '<div class="m-box"><div class="m-label">総再生数</div><div class="m-val">' + fmt(l.views) + '</div><div class="m-delta">' + fmtDelta(l.view_delta) + '</div></div>' +
          '<div class="m-box"><div class="m-label">動画数 / 再生時間</div><div class="m-val">' + fmt(l.videos) + '本</div><div class="m-label" style="color:#fbbf24">' + hoursText + '</div></div>' +
        '</div>' +
        '<div class="bar-wrap">' +
          '<div class="bar-labels">' +
            '<span style="color:#34d399">視聴継続: ' + (stay !== null ? stay + '%' : '未入力') + '</span>' +
            '<span style="color:#f87171">スワイプ離脱: ' + (swipe !== null ? swipe + '%' : '-') + '</span>' +
          '</div>' +
          '<div class="bar-track">' +
            '<div class="bar-stay" style="width:' + stayPct + '%"></div>' +
            '<div class="bar-swipe" style="width:' + (stay !== null ? (100 - stayPct) : 0) + '%"></div>' +
          '</div>' +
        '</div>' +
        makeSparkline(c.history) +
        '<div class="edit-row">' +
          '<input type="number" step="0.1" id="stay_' + c.key + '" placeholder="継続率%" value="' + (stay !== null ? stay : '') + '">' +
          '<input type="number" step="0.1" id="hr_' + c.key + '" placeholder="再生時間h" value="' + (l.watch_hours !== null ? l.watch_hours : '') + '">' +
          '<button class="btn" onclick="saveMetric(\\'' + c.key + '\\', this)">保存</button>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.style.display = 'block';
    setTimeout(() => { t.style.display = 'none'; }, 2200);
  }

  function saveMetric(key, btn) {
    btn.disabled = true;
    const stay = document.getElementById('stay_' + key).value;
    const hr = document.getElementById('hr_' + key).value;
    google.script.run.withSuccessHandler(function(data) {
      btn.disabled = false;
      render(data);
      showToast('スプレッドシートに保存しました！');
    }).withFailureHandler(function(err) {
      btn.disabled = false;
      alert('保存エラー: ' + err);
    }).saveManualMetrics(key, stay, hr, '');
  }

  google.script.run.withSuccessHandler(render).getDashboardData();
</script>
</body>
</html>`;
}
