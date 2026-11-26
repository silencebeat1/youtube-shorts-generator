/**
 * GitHub Actions から完成した YouTube Shorts 動画 (.mp4) とメタデータ (.txt) を受け取り、
 * Google Drive の `YouTube_Shorts_Output` フォルダに自動保存する Google Apps Script (Webアプリ)
 */

const ROOT_FOLDER_ID = '15YWgGPyAZZKiBeitMjQVU8j3naRZuOp2'; // YouTube_Shorts_Output
const UPLOAD_TOKEN = 'shorts-upload-secret-2026';

function getOrCreateSubfolder_(parentFolder, name) {
  if (!name) return parentFolder;
  const folders = parentFolder.getFoldersByName(name);
  return folders.hasNext() ? folders.next() : parentFolder.createFolder(name);
}

function doPost(e) {
  try {
    const params = (e && e.parameter) || {};
    if (UPLOAD_TOKEN && (params.token || '') !== UPLOAD_TOKEN) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Unauthorized token' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    if (!e || !e.postData || !e.postData.contents) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, error: 'Empty request body' })
      ).setMimeType(ContentService.MimeType.JSON);
    }

    const filename = params.filename || ('shorts_' + Date.now() + '.mp4');
    const mimeType =
      params.mime || (filename.endsWith('.mp4') ? 'video/mp4' : 'text/plain');
    const rootFolder = DriveApp.getFolderById(ROOT_FOLDER_ID);
    const targetFolder = getOrCreateSubfolder_(rootFolder, params.subfolder || '');

    const bytes =
      params.encoding === 'base64'
        ? Utilities.base64Decode(e.postData.contents)
        : Utilities.newBlob(e.postData.contents).getBytes();

    const blob = Utilities.newBlob(bytes, mimeType, filename);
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
