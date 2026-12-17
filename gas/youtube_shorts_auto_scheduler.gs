/**
 * 4チャンネル YouTube 自動投稿スケジューラー（JST正確トリガー版）
 * 対象プロジェクト：youtubeショートAUTO
 *
 * スケジュール（JST）：
 * - 🚗 Meritor Shorts   : 毎日 11:45 / 19:45
 * - 🚗 Meritor Long     : 月・水・金 18:00
 * - ⚡ 1分AI速報ラボ     : 毎日 12:00 / 20:45
 * - 🔍 1分ミステリー     : 毎日 20:15
 * - 🌌 宇宙・科学ラボ    : 毎日 12:15 / 16:00（夕方ゴールデンタイム狙い版！）
 *
 * 復元手順：
 * 1. 「youtubeショートAUTO」のコードにこれを貼り付けて保存
 * 2. 上部の関数選択で「setupDailyScheduler」を選んで「実行」を1回タップ
 *    （※スクリプトプロパティのGITHUB_TOKENはそのまま自動読み込みされます）
 */

const REPO = 'silencebeat1/youtube-shorts-generator';

const DAILY_JOBS = [
  { name: 'runMeritorMorning', hour: 11, minute: 45, workflow: 'generate_shorts.yml' },
  { name: 'runAiLabNoon', hour: 12, minute: 0, workflow: 'generate_ai_lab_shorts.yml' },
  { name: 'runSpaceNoon', hour: 12, minute: 15, workflow: 'generate_space_shorts.yml' },
  { name: 'runSpaceEvening', hour: 16, minute: 0, workflow: 'generate_space_shorts.yml' },
  { name: 'runMeritorNight', hour: 19, minute: 45, workflow: 'generate_shorts.yml' },
  { name: 'runMysteryNight', hour: 20, minute: 15, workflow: 'generate_mystery_shorts.yml' },
  { name: 'runAiLabNight', hour: 20, minute: 45, workflow: 'generate_ai_lab_shorts.yml' },
];

function getGithubToken_() {
  const props = PropertiesService.getScriptProperties();
  const token =
    props.getProperty('GITHUB_TOKEN') ||
    props.getProperty('GITHUB_PAT') ||
    props.getProperty('GH_TOKEN') ||
    props.getProperty('TOKEN');
  if (!token) {
    throw new Error(
      'スクリプトプロパティに GITHUB_TOKEN が見つかりません。プロジェクトの設定→スクリプトプロパティを確認してください。'
    );
  }
  return token.trim();
}

function triggerWorkflow_(workflowFile, inputs) {
  const token = getGithubToken_();
  const url = 'https://api.github.com/repos/' + REPO + '/actions/workflows/' + workflowFile + '/dispatches';
  const payload = { ref: 'main' };
  if (inputs) payload.inputs = inputs;

  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });
  Logger.log(workflowFile + ' -> HTTP ' + res.getResponseCode() + ' ' + res.getContentText());
}

// 各枠の実行関数
function runMeritorMorning() { triggerWorkflow_('generate_shorts.yml'); }
function runMeritorNight() { triggerWorkflow_('generate_shorts.yml'); }
function runAiLabNoon() { triggerWorkflow_('generate_ai_lab_shorts.yml'); }
function runAiLabNight() { triggerWorkflow_('generate_ai_lab_shorts.yml'); }
function runSpaceNoon() { triggerWorkflow_('generate_space_shorts.yml'); }
function runSpaceEvening() { triggerWorkflow_('generate_space_shorts.yml'); }
function runMysteryNight() { triggerWorkflow_('generate_mystery_shorts.yml'); }

function runMeritorLong() {
  const day = new Date().getDay(); // 1=月, 3=水, 5=金
  if (day === 1 || day === 3 || day === 5) {
    triggerWorkflow_('generate_long_video.yml');
  }
}

/**
 * 毎日 00:10 JST に自動実行され、その日の正確な分単位トリガーをセットする親関数
 */
function scheduleTodayTriggers() {
  // 既存のワンショット実行トリガーを掃除（scheduleTodayTriggers 自体は残す）
  ScriptApp.getProjectTriggers().forEach((t) => {
    if (t.getHandlerFunction() !== 'scheduleTodayTriggers') {
      ScriptApp.deleteTrigger(t);
    }
  });

  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  const allJobs = DAILY_JOBS.concat([
    { name: 'runMeritorLong', hour: 18, minute: 0, workflow: 'generate_long_video.yml' },
  ]);

  allJobs.forEach((job) => {
    const target = new Date(y, m, d, job.hour, job.minute, 0);
    if (target.getTime() > now.getTime() + 60 * 1000) {
      ScriptApp.newTrigger(job.name).timeBased().at(target).create();
      Logger.log('Scheduled ' + job.name + ' at ' + target);
    }
  });
}

/**
 * ★最初に1回だけ実行してください★
 * 毎日 00:10 JST の親トリガー＋今日の残り分のトリガーをすべてセットします
 */
function setupDailyScheduler() {
  // 既存トリガーをすべてリセット
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));

  // 毎日 00:00〜01:00 JST にその日の分単位トリガーを作成する親トリガー
  ScriptApp.newTrigger('scheduleTodayTriggers')
    .timeBased()
    .everyDays(1)
    .atHour(0)
    .nearMinute(10)
    .create();

  // 今日の残り時間分も今すぐセット
  scheduleTodayTriggers();
  Logger.log('All triggers restored successfully!');
}
