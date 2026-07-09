/**
 * Webhook Handler
 *
 * Receives AppSheet submissions, validates incoming data,
 * prevents duplicate processing, and coordinates automated
 * Slack reporting workflows.
 */

// Sanitized Google Apps Script excerpt.
// Sensitive values such as Slack tokens, channel IDs, and folder IDs
// are stored in Script Properties and are not included in this repository.

function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(10000);

    const rawBody = e?.postData?.contents || "{}";
    const data = JSON.parse(rawBody);

    const reportId = cleanText(data.ReportID, "");
    const shiftKey = cleanText(data.Shift_Key, "");
    const fallbackHash = Utilities.base64EncodeWebSafe(
      Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, rawBody)
    );

    const dedupeKey = "posted_shift_report_" + (reportId || fallbackHash);
    const props = PropertiesService.getScriptProperties();

    if (props.getProperty(dedupeKey)) {
      return jsonResponse({ status: "duplicate_ignored", key: dedupeKey });
    }

    props.setProperty(dedupeKey, new Date().toISOString());

    const lead = data.Lead_Name || "N/A";
    const score = data.AHA_Score || "0";
    const summary = data.Shift_Summary || "No summary provided.";

    const choreSubmit = data.Chore_Submit || "N/A";
    const dishCheck = data.Dish_Check || "N/A";
    const tmIssue = data.TM_Issue || "None";
    const tsVw = data.TS_VW || "N/A";
    const shoutout = data.TM_Shoutout || "None";
    const develop = data.TM_Develop || "None";
    const leadComm = data.TL_Comm || "None";

    Utilities.sleep(10000);

    applyMasterGradesToStationChecks(data);

    const stations = shiftKey ? getStationChecksByShift(shiftKey) : [];
    const cleaningChores = shiftKey ? getCleaningChoresByShift(shiftKey) : [];

    const stationsText = formatStationsForMainMessage(stations);
    const cleaningText = formatCleaningChoresForMainMessage(cleaningChores);
