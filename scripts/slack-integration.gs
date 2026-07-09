/**
 * Slack Integration
 *
 * Handles communication with the Slack API including
 * message creation, threaded replies, and photo uploads.
 */

// Sanitized Google Apps Script excerpt.
// Sensitive values such as Slack tokens, channel IDs, and folder IDs
// are stored in Script Properties and are not included in this repository.

function slackPostMessage(text, threadTs) {
  const token = PropertiesService.getScriptProperties().getProperty("SLACK_BOT_TOKEN");
  const channel = PropertiesService.getScriptProperties().getProperty("SLACK_CHANNEL_ID");

  const payload = {
    channel: channel,
    text: text
  };

  if (threadTs) payload.thread_ts = threadTs;

  const response = UrlFetchApp.fetch("https://slack.com/api/chat.postMessage", {
    method: "post",
    contentType: "application/json",
    headers: {
      Authorization: "Bearer " + token
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  const result = JSON.parse(response.getContentText());

  if (!result.ok) {
    throw new Error("Slack post error: " + response.getContentText());
  }

  return result;
}

function findDriveFileFromAppSheetPath(appSheetPath) {
  const filename = extractAppSheetFilename(appSheetPath);

  const folderId = PropertiesService
    .getScriptProperties()
    .getProperty("APPSHEET_IMAGE_FOLDER_ID");

  if (!folderId) {
    throw new Error("Missing APPSHEET_IMAGE_FOLDER_ID script property.");
  }

  return findFileInFolderByName(folderId, filename, "AppSheet image folder");
}

function findDriveFileFromChorePath(appSheetPath) {
  const filename = extractAppSheetFilename(appSheetPath);

  const folderId = PropertiesService
    .getScriptProperties()
    .getProperty("APPSHEET_CHORE_IMAGE_FOLDER_ID");

  if (!folderId) {
    throw new Error("Missing APPSHEET_CHORE_IMAGE_FOLDER_ID script property.");
  }

  return findFileInFolderByName(folderId, filename, "Cleaning_Chores image folder");
}

function findDriveFileSmart(appSheetPath) {
  const filename = extractAppSheetFilename(appSheetPath);

  const possibleFolderProps = [
    "APPSHEET_MASTER_IMAGE_FOLDER_ID",
    "APPSHEET_IMAGE_FOLDER_ID",
    "APPSHEET_CHORE_IMAGE_FOLDER_ID"
  ];

  for (const propName of possibleFolderProps) {
    const folderId = PropertiesService.getScriptProperties().getProperty(propName);

    if (!folderId) continue;

    try {
      return findFileInFolderByName(folderId, filename, propName);
    } catch (err) {}
  }

  const files = DriveApp.getFilesByName(filename);

  if (files.hasNext()) {
    return files.next();
  }

  throw new Error("Could not find file in Drive. Filename: " + filename);
}

function extractAppSheetFilename(value) {
  const text = String(value);

  const match = text.match(/fileName=([^&]+)/);

  if (match && match[1]) {
    return decodeURIComponent(match[1]).split("/").pop();
  }

  return text.split("/").pop();
}

function findFileInFolderByName(folderId, filename, folderLabel) {
  const folder = DriveApp.getFolderById(folderId);
  const files = folder.getFilesByName(filename);

  if (files.hasNext()) {
    return files.next();
  }

  throw new Error("Could not find file in " + folderLabel + ". Filename: " + filename);
}
