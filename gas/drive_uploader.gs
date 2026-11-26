/**
 * GitHub Actions から完成した YouTube Shorts 動画 (.mp4) とメタデータ (.txt) を受け取り、
 * Google Drive の `YouTube_Shorts_Output` フォルダに自動保存する Google Apps Script (Webアプリ)
 *
 * 【セットアップ手順（初回のみ・スマホ/ブラウザで完結）】
 * 1. https://script.google.com/ で「新しいプロジェクト」を作成
 * 2. このコードをそのまま貼り付けて保存
 * 3. 右上の「デプロイ」→「新しいデプロイ」→ 種類「ウェブアプリ」
 *    - 次のユーザーとして実行: 自分
 *    - アクセスできるユーザー: 全員（※トークンで保護されます）
 * 4. 発行されたウェブアプリ URL をコピーし、GitHub リポジトリの Secrets に登録:
 *    - Name: GAS_UPLOAD_URL
 *    - Secret: コピーしたウェブアプリ URL
 *    （任意）Name: GAS_UPLOAD_TOKEN / Secret: 下の UPLOAD_TOKEN と同じ文字列
 */

const ROOT_FOLDER_ID = '15YWgGPyAZZKiBeitMjQVU8j3naRZuOp2'; // YouTube_Shorts_Output
const UPLOAD_TOKEN = 'shorts-upload-secret-2026'; // 任意で好きな文字列に変更OK

function getOrCreateSubfolder_(parentFolder, name) {
  if (!name) return parentFolder;
  const folders = parentFolder.getFoldersByName(name);
  if (folders.hasNext()) {
    return folders.next();
  }
  return parentFolder.createFolder(name);
}

function doPost(e) {
  try {
    const params = (e && e.parameter) || {};
    const token = params.token || '';

    if (UPLOAD_TOKEN && token !== UPLOAD_TOKEN) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Unauthorized token' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const filename = params.filename || ('shorts_' + Date.now() + '.mp4');
    const subfolderName = params.subfolder || '';
    const mimeType =
      params.mime ||
      (filename.endsWith('.mp4') ? 'video/mp4' : 'text/plain');

    if (!e || !e.postData || !e.postData.bytes) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Empty request body' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const rootFolder = DriveApp.getFolderById(ROOT_FOLDER_ID);
    const targetFolder = getOrCreateSubfolder_(rootFolder, subfolderName);
    const blob = Utilities.newBlob(e.postData.bytes, mimeType, filename);
    const file = targetFolder.createFile(blob);

    return ContentService.createTextOutput(
      JSON.stringify({
        ok: true,
        fileId: file.getId(),
        fileName: file.getName(),
        fileUrl: file.getUrl(),
        folderUrl: targetFolder.getUrl(),
      })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ ok: true, message: 'YouTube Shorts Drive Uploader is active.' })
  ).setMimeType(ContentService.MimeType.JSON);
}
