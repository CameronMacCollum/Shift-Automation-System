/**
 * Report Formatting Utilities
 *
 * Helper functions used to format grades,
 * timestamps, shift summaries, and other
 * report content before publication.
 */

// Sanitized Google Apps Script excerpt.
// Sensitive values such as Slack tokens, channel IDs, and folder IDs
// are stored in Script Properties and are not included in this repository.

const mainMessage =
      "🚀 *Shift Report Submitted*\n" +
      "━━━━━━━━━━━━━━━━━━\n" +
      "*Shift:* " + formatShiftHeader(data) + "\n" +
      "*Lead:* " + lead + "\n" +
      "*AHA Average:* " + score + "\n" +
      cleaningText + "\n\n" +

      "📝 *Shift Summary:*\n" +
      summary + "\n\n" +

      "✅ *Completion Checks:*\n" +
      "• *Chores Completed:* " + choreSubmit + "\n" +
      "• *Dish Checks Submitted:* " + dishCheck + "\n\n" +

      "⚠️ *Team Member Issues:*\n" +
      "• *Issue Notes:* " + tmIssue + "\n" +
      "• *Tardy Slip / Verbal Warning Completed:* " + tsVw + "\n\n" +

      "🌟 *Team Member Shoutout:*\n" +
      shoutout + "\n\n" +

      "📈 *Team Member Development:*\n" +
      develop + "\n\n" +

      "📣 *Lead Communication:*\n" +
      leadComm + "\n\n" +

      "📍 *Station Checks:*\n" +
      stationsText;

    const mainPost = slackPostMessage(mainMessage);

    const checklistPhoto = cleanText(data.Paper_Checklist_Photo, "");

    if (checklistPhoto) {
      try {
        uploadPaperChecklistToSlack(checklistPhoto, mainPost.ts);
      } catch (checklistErr) {
        slackPostMessage(
          "📋 *Paper Checklist*\n⚠️ Upload failed.\nReason: " + checklistErr.toString(),
          mainPost.ts
        );
      }

      Utilities.sleep(800);
    }

    stations.forEach(station => {
      const stationMessage =
        "📍 *" + cleanText(station.station, "Unknown Station") + "* — " + cleanText(station.name, "Unknown TM") + "\n" +
        "*Grade:* " + formatGrade(station.grade) + "\n" +
        "*Station Summary:* " + cleanText(station.summary, "No station summary provided.");

      if (station.photos.length > 0) {
        try {
          uploadStationPhotosToSlack(station, stationMessage, mainPost.ts);
        } catch (photoErr) {
          slackPostMessage(
            stationMessage + "\n\n⚠️ Photo upload failed.\nReason: " + photoErr.toString(),
            mainPost.ts
          );
        }
      } else {
        slackPostMessage(stationMessage, mainPost.ts);
      }

      Utilities.sleep(800);
    });

    Utilities.sleep(800);

    if (cleaningChores.length > 0) {
      try {
        uploadCleaningChoresToSlack(cleaningChores, mainPost.ts);
      } catch (choreErr) {
        slackPostMessage(
          "🧽 *Cleaning Chores*\n" +
          "⚠️ Cleaning chore photo upload failed.\nReason: " +
          choreErr.toString(),
          mainPost.ts
        );
      }
    } else {
      slackPostMessage(
        "🧽 *Cleaning Chores (0/4)*\n" +
        "No cleaning chore photos were submitted for this shift.",
        mainPost.ts
      );
    }

    return jsonResponse({
      status: "ok",
      slack_ts: mainPost.ts,
      dedupe_key: dedupeKey
    });

  } catch (err) {
    return jsonResponse({
      status: "error",
      message: err.toString()
    });

  } finally {
    try {
      lock.releaseLock();
    } catch (lockErr) {}
  }
}

function applyMasterGradesToStationChecks(data) {
  const shiftKey = cleanText(data.Shift_Key, "");
  if (!shiftKey) return;

  const gradeMap = {
    "10:30 AM Transition": data.AM_Transition_Grade,
    "Primary & Fries": data.Primary_Fries_Grade,
    "Secondary": data.Secondary_Grade,
    "Breading": data.Breading_Grade,
    "Machines": data.Machines_Grade,
    "Dish": data.Dish_Grade
  };

  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Station_Checks");
  const values = sheet.getDataRange().getValues();
  const headers = values[0];

  const shiftIndex = headers.indexOf("Shift_Key");
  const stationIndex = headers.indexOf("Station_Name");
  const gradeIndex = headers.indexOf("Station_Grade");

  if (shiftIndex === -1 || stationIndex === -1 || gradeIndex === -1) {
    throw new Error("Missing Shift_Key, Station_Name, or Station_Grade column in Station_Checks.");
  }

  for (let r = 1; r < values.length; r++) {
    const rowShiftKey = cleanText(values[r][shiftIndex], "");
    const stationName = cleanText(values[r][stationIndex], "");
    const masterGrade = gradeMap[stationName];

    if (
      rowShiftKey === shiftKey &&
      masterGrade !== undefined &&
      masterGrade !== null &&
      String(masterGrade).trim() !== ""
    ) {
      sheet.getRange(r + 1, gradeIndex + 1).setValue(masterGrade);
    }
  }

  SpreadsheetApp.flush();
}

function getStationChecksByShift(shiftKey) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Station_Checks");
  const data = sheet.getDataRange().getValues();

  const headers = data[0];
  const rows = data.slice(1);

  const shiftIndex = headers.indexOf("Shift_Key");
  const stationIndex = headers.indexOf("Station_Name");
  const nameIndex = headers.indexOf("TM_Name");
  const gradeIndex = headers.indexOf("Station_Grade");
  const summaryIndex = headers.indexOf("Station_Summary");

  const photoIndexes = [
    headers.indexOf("Photo_1"),
    headers.indexOf("Photo_2"),
    headers.indexOf("Photo_3"),
    headers.indexOf("Photo_4"),
    headers.indexOf("Photo_5")
  ];

  return rows
    .filter(row => row[shiftIndex] === shiftKey)
    .map(row => ({
      station: row[stationIndex],
      name: row[nameIndex],
      grade: row[gradeIndex],
      summary: row[summaryIndex],
      photos: photoIndexes
        .map(i => i >= 0 ? row[i] : "")
        .filter(p => p)
    }));
}

function getCleaningChoresByShift(shiftKey) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Cleaning_Chores");

  if (!sheet) return [];

  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];

  const headers = data[0];
  const rows = data.slice(1);

  const shiftIndex = headers.indexOf("Shift_Key");
  const submittedByIndex = headers.indexOf("Submitted_By");
  const photoIndex = headers.indexOf("Photo");
  const notesIndex = headers.indexOf("Notes");
  const timestampIndex = headers.indexOf("Timestamp");

  if (shiftIndex === -1 || submittedByIndex === -1 || photoIndex === -1) {
    throw new Error("Missing Shift_Key, Submitted_By, or Photo column in Cleaning_Chores.");
  }

  return rows
    .filter(row => cleanText(row[shiftIndex], "") === shiftKey)
    .map(row => ({
      submittedBy: row[submittedByIndex],
      photo: row[photoIndex],
      notes: notesIndex >= 0 ? row[notesIndex] : "",
      timestamp: timestampIndex >= 0 ? row[timestampIndex] : ""
    }))
    .filter(chore => chore.photo)
    .sort((a, b) => {
      const aTime = new Date(a.timestamp).getTime();
      const bTime = new Date(b.timestamp).getTime();
      if (isNaN(aTime) || isNaN(bTime)) return 0;
      return aTime - bTime;
    });
}

function formatStationsForMainMessage(stations) {
  if (!stations || stations.length === 0) {
    return "No station checks submitted.";
  }

  return stations
    .map(station => {
      return "• " +
        compactGrade(station.grade) +
        " " +
        cleanText(station.station, "Unknown Station") +
        " — " +
        cleanText(station.name, "Unknown TM");
    })
    .join("\n");
}

function formatCleaningChoresForMainMessage(cleaningChores) {
  const count = cleaningChores ? cleaningChores.length : 0;
  const cappedCount = Math.min(count, 4);

  if (cappedCount >= 4) {
    return "🧽 *Cleaning Chores:* 4/4 ✅";
  }

  return "🧽 *Cleaning Chores:* " + cappedCount + "/4 submitted";
}

function uploadPaperChecklistToSlack(photoPath, threadTs) {
  const token = PropertiesService.getScriptProperties().getProperty("SLACK_BOT_TOKEN");
  const channel = PropertiesService.getScriptProperties().getProperty("SLACK_CHANNEL_ID");

  const file = findDriveFileSmart(photoPath);
  const blob = file.getBlob();
  const fileBytes = blob.getBytes();
  const filename = file.getName();

  const uploadUrlResponse = UrlFetchApp.fetch("https://slack.com/api/files.getUploadURLExternal", {
    method: "post",
    headers: {
      Authorization: "Bearer " + token
    },
    payload: {
      filename: filename,
      length: String(fileBytes.length)
    },
    muteHttpExceptions: true
  });

  const uploadUrlResult = JSON.parse(uploadUrlResponse.getContentText());

  if (!uploadUrlResult.ok) {
    throw new Error("Slack checklist upload URL error: " + uploadUrlResponse.getContentText());
  }

  const uploadResponse = UrlFetchApp.fetch(uploadUrlResult.upload_url, {
    method: "post",
    contentType: blob.getContentType(),
    payload: fileBytes,
    muteHttpExceptions: true
  });

  const uploadCode = uploadResponse.getResponseCode();

  if (uploadCode < 200 || uploadCode >= 300) {
    throw new Error("Slack checklist file binary upload failed: HTTP " + uploadCode);
  }

  const completeResponse = UrlFetchApp.fetch("https://slack.com/api/files.completeUploadExternal", {
    method: "post",
    contentType: "application/json",
    headers: {
      Authorization: "Bearer " + token
    },
    payload: JSON.stringify({
      files: [{
        id: uploadUrlResult.file_id,
        title: "Paper Checklist"
      }],
      channel_id: channel,
      thread_ts: threadTs,
      initial_comment: "📋 *Paper Checklist*"
    }),
    muteHttpExceptions: true
  });

  const completeResult = JSON.parse(completeResponse.getContentText());

  if (!completeResult.ok) {
    throw new Error("Slack checklist complete upload error: " + completeResponse.getContentText());
  }

  return completeResult;
}

function uploadCleaningChoresToSlack(cleaningChores, threadTs) {
  const token = PropertiesService.getScriptProperties().getProperty("SLACK_BOT_TOKEN");
  const channel = PropertiesService.getScriptProperties().getProperty("SLACK_CHANNEL_ID");

  const completedFiles = [];
  const count = Math.min(cleaningChores.length, 4);

  const lines = [
    "🧽 *Cleaning Chores (" + count + "/4" + (count >= 4 ? " ✅" : "") + ")*",
    "━━━━━━━━━━━━━━━━━━"
  ];

  cleaningChores.slice(0, 4).forEach((chore, index) => {
    const submittedBy = cleanText(chore.submittedBy, "Unknown TM");
    const timestamp = formatTimestamp(chore.timestamp);
    const notes = cleanText(chore.notes, "");

    lines.push("");
    lines.push("*Photo " + (index + 1) + "* — " + submittedBy);

    if (timestamp) {
      lines.push("🕒 " + timestamp);
    }

// -------------------------------------------------------

function getGradeEmoji(grade) {
  const n = Number(grade);

  if (isNaN(n) || n <= 0) return "❗";
  if (n >= 9) return "🟢";
  if (n >= 7) return "🟡";
  return "🔴";
}

function formatGrade(grade) {
  const n = Number(grade);

  if (isNaN(n) || n <= 0) return "❗ Not Graded";
  return getGradeEmoji(n) + " " + n + "/10";
}

function compactGrade(grade) {
  const n = Number(grade);

  if (isNaN(n) || n <= 0) return "❗ Not Graded";
  return getGradeEmoji(n) + " (" + n + ")";
}

function formatShiftHeader(data) {
  const date = data.Date || "N/A";
  const dayPart = data.Day_Part || data.Shift_Type || "N/A";

  return date + " • " + dayPart;
}

function formatTimestamp(value) {
  if (!value) return "";

  const date = new Date(value);

  if (isNaN(date.getTime())) {
    return String(value);
  }

  return Utilities.formatDate(date, Session.getScriptTimeZone(), "h:mm a");
}

function cleanText(value, fallback) {
  if (value === null || value === undefined || String(value).trim() === "") {
    return fallback;
  }

  return String(value).trim();
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
