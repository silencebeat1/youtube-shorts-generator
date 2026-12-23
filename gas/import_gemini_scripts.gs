/**
 * Gemini スケジュール生成「YouTube台本ストック_YYYY-MM-DD」自動取り込みスクリプト（GAS）
 *
 * 仕組み（0円・APIキー不要）：
 * 1. Geminiのスケジュール機能（毎朝9時）が Google ドキュメント「YouTube台本ストック_YYYY-MM-DD」に
 *    JSON形式で4チャンネル分の台本を保存する。
 * 2. このGASが毎日10時（JST）に自動実行し、未処理のドキュメントを検索して
 *    JSON抽出 → 厳格検証 → チャンネル別フォルダへ連番でGitHub(main)へ自動コミットする。
 * 3. 処理完了したドキュメントは「[登録済] 」を先頭に付けて重複登録を防ぐ。
 *
 * セットアップ手順（既存「youtubeショートAUTO」プロジェクトに追加OK）：
 * 1. 左の「＋」→「スクリプト」でファイル名「import_gemini_scripts」を作り、このコードを貼り付けて保存。
 * 2. 上部の関数選択で「setupGeminiStockImporter」を選んで「実行」を1回だけクリック。
 *    （※既存の投稿スケジュールトリガーには一切触れません）
 *    （※スクリプトプロパティの GITHUB_TOKEN をそのまま共用します）
 */

const IMPORTER_REPO = 'silencebeat1/youtube-shorts-generator';
const DOC_PREFIX = 'YouTube台本ストック_';
const DONE_PREFIX = '[登録済] ';
const ERROR_PREFIX = '[要確認] ';
const IMPORTER_HANDLER = 'importGeminiStockDocs';

const CHANNEL_DEFAULTS = {
  scripts: {
    width: 1080,
    height: 1920,
    fps: 30,
    fallbackImage: 'images/photo_winter_icy_road.jpg',
    voicevox_config: {
      speaker_id: 52,
      speaker_name: '雀松朱司',
      style_name: 'ノーマル',
      speedScale: 1.12,
      pitchScale: 0.0,
      intonationScale: 1.08,
      prePhonemeLength: 0.05,
      postPhonemeLength: 0.1,
      padding_sec: 0.14,
    },
  },
  ai_scripts: {
    width: 1080,
    height: 1920,
    fps: 30,
    series_header: '1分AI速報ラボ',
    fallbackImage: 'images/ai_lab/bg_ai_agent_hub.jpg',
    voicevox_config: {
      speaker_id: 9,
      speaker_name: '波音リツ',
      style_name: 'ノーマル',
      speedScale: 1.16,
      pitchScale: 0.0,
      intonationScale: 1.12,
      prePhonemeLength: 0.05,
      postPhonemeLength: 0.1,
      padding_sec: 0.12,
    },
  },
  space_scripts: {
    width: 1080,
    height: 1920,
    fps: 30,
    series_header: '宇宙・科学ラボ',
    fallbackImage: 'images/space/bg_space_night_sky.jpg',
    voicevox_config: {
      speaker_id: 13,
      speaker_name: '青山龍星',
      style_name: 'ノーマル',
      speedScale: 1.08,
      pitchScale: 0.0,
      intonationScale: 1.1,
      prePhonemeLength: 0.05,
      postPhonemeLength: 0.1,
      padding_sec: 0.14,
    },
  },
  mystery_scripts: {
    width: 1080,
    height: 1920,
    fps: 30,
    template: 'mystery_chibi',
    series_header: '【1分ミステリー】',
    fallbackImage: 'images/mystery/bg_elevator_night.jpg',
    voicevox_config: {
      speaker_id: 13,
      speaker_name: '青山龍星',
      style_name: 'ノーマル',
      speedScale: 1.08,
      pitchScale: 0.0,
      intonationScale: 1.1,
      prePhonemeLength: 0.05,
      postPhonemeLength: 0.1,
      padding_sec: 0.16,
    },
  },
};

function setupGeminiStockImporter() {
  // 既存の importGeminiStockDocs トリガーだけを削除（投稿スケジューラーには触れない）
  ScriptApp.getProjectTriggers().forEach((t) => {
    if (t.getHandlerFunction() === IMPORTER_HANDLER) {
      ScriptApp.deleteTrigger(t);
    }
  });
  ScriptApp.newTrigger(IMPORTER_HANDLER)
    .timeBased()
    .everyDays(1)
    .atHour(10)
    .nearMinute(5)
    .inTimezone('Asia/Tokyo')
    .create();
  Logger.log('✅ 毎日10:05 JSTごろに YouTube台本ストック を自動取り込みするトリガーを設定しました');
}

function getImporterGithubToken_() {
  const props = PropertiesService.getScriptProperties();
  const token =
    props.getProperty('GITHUB_TOKEN') ||
    props.getProperty('GITHUB_PAT') ||
    props.getProperty('GH_TOKEN') ||
    props.getProperty('TOKEN');
  if (!token) {
    throw new Error('スクリプトプロパティに GITHUB_TOKEN が見つかりません。');
  }
  return token.trim();
}

function ghApiJson_(path, method, payload, token) {
  const url = 'https://api.github.com/repos/' + IMPORTER_REPO + '/' + path;
  const options = {
    method: method || 'get',
    muteHttpExceptions: true,
    headers: {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  };
  if (payload !== undefined && payload !== null) {
    options.contentType = 'application/json';
    options.payload = JSON.stringify(payload);
  }
  const resp = UrlFetchApp.fetch(url, options);
  const code = resp.getResponseCode();
  const text = resp.getContentText();
  if (code < 200 || code >= 300) {
    throw new Error('GitHub API Error (' + code + ') on ' + path + ': ' + text);
  }
  return text ? JSON.parse(text) : null;
}

function extractJsonBlocks_(docText) {
  const blocks = [];

  // 1) Markdown ```json ... ``` フェンス形式
  const fenced = /```json\s*([\s\S]*?)```/gi;
  let m;
  while ((m = fenced.exec(docText)) !== null) {
    const raw = m[1].trim();
    if (raw) blocks.push(raw);
  }
  if (blocks.length > 0) return blocks;

  // 2) Googleドキュメントのネイティブコードブロック（\uec03 ... \uec02）
  const gdocCode = /\uec03([\s\S]*?)\uec02/g;
  while ((m = gdocCode.exec(docText)) !== null) {
    const raw = m[1].replace(/^\s*json\s*/i, '').trim();
    if (raw.startsWith('{') || raw.startsWith('[')) blocks.push(raw);
  }
  if (blocks.length > 0) return blocks;

  // 3) フォールバック：トップレベルの { ... } をバランス走査してJSON抽出
  const cleaned = docText.replace(/[\uec02\uec03\ufeff]/g, '');
  let depth = 0;
  let start = -1;
  let inStr = false;
  let esc = false;
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inStr) {
      if (esc) {
        esc = false;
      } else if (ch === '\\') {
        esc = true;
      } else if (ch === '"') {
        inStr = false;
      }
      continue;
    }
    if (ch === '"') {
      inStr = true;
    } else if (ch === '{') {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0 && start !== -1) {
        const candidate = cleaned.slice(start, i + 1).trim();
        if (candidate.includes('"video_meta"') && candidate.includes('"scenes"')) {
          blocks.push(candidate);
        }
        start = -1;
      }
    }
  }
  return blocks;
}

function detectTargetDir_(obj) {
  const explicit = String(obj.target_dir || '').trim();
  if (CHANNEL_DEFAULTS[explicit]) return explicit;

  const meta = obj.video_meta || {};
  const series = String(meta.series_header || '');
  const id = String(meta.id || '');
  const title = String(meta.title || '');

  if (series.includes('ミステリー') || id.startsWith('mystery') || meta.template === 'mystery_chibi') {
    return 'mystery_scripts';
  }
  if (series.includes('AI') || id.startsWith('ai')) {
    return 'ai_scripts';
  }
  if (series.includes('宇宙') || series.includes('科学') || id.startsWith('sp')) {
    return 'space_scripts';
  }
  if (id.startsWith('sc') || title.includes('車') || title.includes('タイヤ')) {
    return 'scripts';
  }
  return null;
}

function validateAndNormalize_(rawObj) {
  if (!rawObj || typeof rawObj !== 'object') {
    throw new Error('JSONオブジェクトではありません');
  }
  const targetDir = detectTargetDir_(rawObj);
  if (!targetDir) {
    throw new Error('target_dir（scripts / ai_scripts / space_scripts / mystery_scripts）が判定できません');
  }
  const meta = rawObj.video_meta;
  if (!meta || !meta.title) {
    throw new Error('video_meta.title がありません');
  }
  const scenes = rawObj.scenes;
  if (!Array.isArray(scenes) || scenes.length < 3) {
    throw new Error('scenes が3シーン未満です');
  }

  const allText = JSON.stringify(rawObj);
  for (const bad of ['お前', 'おまえ', 'お前ら']) {
    if (allText.includes(bad)) {
      throw new Error('禁止ワード「' + bad + '」が含まれています');
    }
  }
  if (targetDir === 'space_scripts' && String(meta.title).includes('1分')) {
    throw new Error('宇宙・科学ラボのタイトルに「1分」が含まれています');
  }

  const def = CHANNEL_DEFAULTS[targetDir];
  const normalizedMeta = Object.assign({}, meta, {
    fps: meta.fps || def.fps,
    width: meta.width || def.width,
    height: meta.height || def.height,
  });
  if (def.series_header && !normalizedMeta.series_header) {
    normalizedMeta.series_header = def.series_header;
  }
  if (def.template && !normalizedMeta.template) {
    normalizedMeta.template = def.template;
  }
  if (!Array.isArray(normalizedMeta.tags)) {
    normalizedMeta.tags = [];
  }

  const normalizedScenes = scenes.map((sc, idx) => {
    if (!sc.telop) {
      throw new Error('scene[' + idx + '] に telop がありません');
    }
    const image = sc.image && String(sc.image).startsWith('images/') ? sc.image : def.fallbackImage;
    return Object.assign({}, sc, {
      id: sc.id || ('s' + (idx + 1)),
      visual_type: sc.visual_type || (idx === 0 ? 'hook_ice' : idx === scenes.length - 1 ? 'outro_cta' : 'summer_pros'),
      image: image,
    });
  });

  const cleanObj = {
    video_meta: normalizedMeta,
    voicevox_config: Object.assign({}, def.voicevox_config, rawObj.voicevox_config || {}),
    scenes: normalizedScenes,
  };
  return { targetDir: targetDir, scriptObj: cleanObj };
}

function getNextSequenceNumber_(targetDir, token) {
  const list = ghApiJson_('contents/' + targetDir, 'get', null, token) || [];
  let maxNum = 0;
  list.forEach((item) => {
    const m = /^(\d+)/.exec(item.name || '');
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  });
  return maxNum + 1;
}

function slugFromId_(idStr) {
  const cleaned = String(idStr || 'auto_script')
    .toLowerCase()
    .replace(/^(sc|ai|sp|mystery_file)\d+[_-]?/, '')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 42);
  return cleaned || 'gemini_auto';
}

function importGeminiStockDocs() {
  return runImport_(false);
}

function testGeminiStockDryRun() {
  return runImport_(true);
}

function runImport_(dryRun) {
  const token = getImporterGithubToken_();
  const query =
    "mimeType = 'application/vnd.google-apps.document' and trashed = false and title contains '" +
    DOC_PREFIX +
    "'";
  const files = DriveApp.searchFiles(query);
  const nextNums = {};
  let importedTotal = 0;

  while (files.hasNext()) {
    const file = files.next();
    const name = file.getName();
    if (name.startsWith(DONE_PREFIX) || name.startsWith(ERROR_PREFIX)) {
      continue;
    }

    Logger.log('Processing doc: ' + name);
    const doc = DocumentApp.openById(file.getId());
    const text = doc.getBody().getText();
    const blocks = extractJsonBlocks_(text);
    if (blocks.length === 0) {
      Logger.log('  -> JSONブロックが見つかりませんでした（スキップ）');
      continue;
    }

    const errors = [];
    let importedInDoc = 0;

    for (let i = 0; i < blocks.length; i++) {
      try {
        const parsed = JSON.parse(blocks[i]);
        const items = Array.isArray(parsed) ? parsed : [parsed];
        for (const item of items) {
          const { targetDir, scriptObj } = validateAndNormalize_(item);
          if (!nextNums[targetDir]) {
            nextNums[targetDir] = getNextSequenceNumber_(targetDir, token);
          }
          const num = nextNums[targetDir]++;
          const numStr = String(num).padStart(2, '0');
          const slug = slugFromId_(scriptObj.video_meta.id);
          const repoPath = targetDir + '/' + numStr + '_' + slug + '.json';
          const contentJson = JSON.stringify(scriptObj, null, 2) + '\n';

          if (dryRun) {
            Logger.log('  [DRY-RUN] Would push: ' + repoPath + ' (' + scriptObj.video_meta.title + ')');
          } else {
            const b64 = Utilities.base64Encode(contentJson, Utilities.Charset.UTF_8);
            ghApiJson_(
              'contents/' + repoPath,
              'put',
              {
                message: 'Auto-import Gemini stock script: ' + repoPath,
                content: b64,
                branch: 'main',
              },
              token
            );
            Logger.log('  ✅ Pushed: ' + repoPath);
          }
          importedInDoc++;
          importedTotal++;
        }
      } catch (e) {
        const msg = 'Block #' + (i + 1) + ': ' + e.message;
        Logger.log('  ⚠️ ' + msg);
        errors.push(msg);
      }
    }

    if (!dryRun) {
      if (errors.length === 0 && importedInDoc > 0) {
        file.setName(DONE_PREFIX + name);
        Logger.log('  ✅ Marked as done: ' + DONE_PREFIX + name);
      } else if (errors.length > 0) {
        doc.getBody().appendParagraph('\n\n--- [GAS取り込みログ] ---\n' + errors.join('\n'));
        file.setName(ERROR_PREFIX + name);
        Logger.log('  ⚠️ Marked for review: ' + ERROR_PREFIX + name);
      }
    }
  }

  Logger.log('完了: 合計 ' + importedTotal + ' 本' + (dryRun ? '（ドライラン）' : '登録'));
  return importedTotal;
}
