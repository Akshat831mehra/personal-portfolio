/**
 * Portfolio contact form — Google Apps Script web app bound to a Google Sheet.
 *
 * Required Script Property:
 *   NOTIFY_EMAIL  Email address that receives new messages.
 *
 * Script Property written automatically:
 *   PORTFOLIO_CONTACTS_FILE_ID  Drive file ID for portfolio-contacts.csv.
 */

var SUBMISSIONS_SHEET = "Submissions";
var SUBMISSION_HEADERS = ["Timestamp", "Name", "Email", "Message"];
var CONTACTS_FILE_NAME = "portfolio-contacts.csv";
var CONTACTS_FILE_ID_PROPERTY = "PORTFOLIO_CONTACTS_FILE_ID";
var NOTIFY_EMAIL_PROPERTY = "NOTIFY_EMAIL";
var UTF8_BOM = "\uFEFF";

function doPost(e) {
  var lock = null;

  try {
    var payload;
    try {
      payload = JSON.parse((e && e.postData && e.postData.contents) || "");
    } catch (parseError) {
      return jsonResponse_({ ok: false, error: "Request body must be valid JSON." });
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return jsonResponse_({ ok: false, error: "Request body must be a JSON object." });
    }

    var name = validateName_(payload.name);
    var email = validateEmail_(payload.email);
    var message = validateMessage_(payload.message);

    lock = LockService.getScriptLock();
    lock.waitLock(30000);

    var sheet = getSubmissionsSheet_();
    var timestamp = new Date();

    sheet.appendRow([
      timestamp,
      safeCell_(name),
      safeCell_(email),
      safeCell_(message),
    ]);
    SpreadsheetApp.flush();

    var contactsFile;
    try {
      contactsFile = rebuildContactsCsv_();
    } catch (csvError) {
      logError_("Unable to rebuild " + CONTACTS_FILE_NAME, csvError);
      // The appended submission is intentionally retained if CSV export fails.
      return jsonResponse_({ ok: false, error: errorMessage_(csvError) });
    }

    try {
      sendNotificationEmail_(contactsFile, {
        name: name,
        email: email,
        message: message,
        timestamp: timestamp,
      });
    } catch (mailError) {
      // The sheet row and rebuilt CSV remain saved even when notification fails.
      logError_("Unable to send contact notification email", mailError);
    }

    return jsonResponse_({ ok: true });
  } catch (error) {
    logError_("Contact form submission failed", error);
    return jsonResponse_({ ok: false, error: errorMessage_(error) });
  } finally {
    if (lock) {
      try {
        lock.releaseLock();
      } catch (releaseError) {
        logError_("Unable to release submission lock", releaseError);
      }
    }
  }
}

function validateName_(value) {
  if (typeof value !== "string") throw new Error("Name is required.");
  var name = value.trim();
  if (!name) throw new Error("Name is required.");
  if (name.length > 100) throw new Error("Name must be at most 100 characters.");
  return name;
}

function validateEmail_(value) {
  if (typeof value !== "string") throw new Error("A valid email is required.");
  var email = value.trim();
  if (!email) throw new Error("A valid email is required.");
  if (email.length > 200) throw new Error("Email must be at most 200 characters.");
  if (!isValidEmail_(email)) throw new Error("A valid email is required.");
  return email;
}

function isValidEmail_(email) {
  // Practical single-address check; the length check is applied separately.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateMessage_(value) {
  if (typeof value !== "string") throw new Error("Message is required.");
  var message = value.trim();
  if (message.length < 10) throw new Error("Message must be at least 10 characters.");
  if (message.length > 4000) throw new Error("Message must be at most 4000 characters.");
  return message;
}

function getSubmissionsSheet_() {
  var spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) throw new Error("No active Google Sheet is bound to this script.");

  var sheet = spreadsheet.getSheetByName(SUBMISSIONS_SHEET);
  if (!sheet) sheet = spreadsheet.insertSheet(SUBMISSIONS_SHEET);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(SUBMISSION_HEADERS);
  } else {
    var firstRow = sheet.getRange(1, 1, 1, SUBMISSION_HEADERS.length).getValues()[0] || [];
    var hasHeaders = SUBMISSION_HEADERS.every(function (header, index) {
      return String(firstRow[index] || "").trim() === header;
    });
    if (!hasHeaders) {
      sheet.insertRowBefore(1);
      sheet.getRange(1, 1, 1, SUBMISSION_HEADERS.length).setValues([SUBMISSION_HEADERS]);
    }
  }

  SpreadsheetApp.flush();
  return sheet;
}

/** Prefix spreadsheet formula injection characters with an apostrophe. */
function safeCell_(value) {
  var text = String(value == null ? "" : value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function csvEscape_(value) {
  var text;
  if (value instanceof Date) {
    text = value.toISOString();
  } else {
    text = String(value == null ? "" : value);
  }
  return '"' + text.replace(/"/g, '""') + '"';
}

function rebuildContactsCsv_() {
  var sheet = getSubmissionsSheet_();
  SpreadsheetApp.flush();

  var lastRow = sheet.getLastRow();
  var rows = lastRow > 0
    ? sheet.getRange(1, 1, lastRow, SUBMISSION_HEADERS.length).getValues()
    : [SUBMISSION_HEADERS];

  var csv = rows
    .map(function (row) {
      return SUBMISSION_HEADERS.map(function (_header, index) {
        return csvEscape_(row[index]);
      }).join(",");
    })
    .join("\r\n");

  return writeContactsCsvFile_(UTF8_BOM + csv);
}

function writeContactsCsvFile_(contents) {
  var properties = PropertiesService.getScriptProperties();
  var fileId = properties.getProperty(CONTACTS_FILE_ID_PROPERTY);
  var file = null;

  if (fileId) {
    // Reuse exactly this file; never silently create a replacement duplicate.
    file = DriveApp.getFileById(fileId);
  } else {
    // On first run, adopt an existing portfolio-contacts.csv if one exists,
    // otherwise create exactly one, then remember its Drive file ID.
    var existing = DriveApp.getFilesByName(CONTACTS_FILE_NAME);
    if (existing.hasNext()) {
      file = existing.next();
    } else {
      file = DriveApp.createFile(CONTACTS_FILE_NAME, contents);
    }
    properties.setProperty(CONTACTS_FILE_ID_PROPERTY, file.getId());
  }

  file.setName(CONTACTS_FILE_NAME);
  file.setContent(contents);
  return file;
}

function sendNotificationEmail_(contactsFile, submission) {
  var properties = PropertiesService.getScriptProperties();
  var notifyEmail = String(properties.getProperty(NOTIFY_EMAIL_PROPERTY) || "").trim();
  if (!notifyEmail) throw new Error("Script Property NOTIFY_EMAIL is required.");

  var subject = "New portfolio message from " + submission.name;
  var body = [
    "You have a new message from your portfolio.",
    "",
    "Name: " + submission.name,
    "Email: " + submission.email,
    "Received: " + submission.timestamp.toISOString(),
    "",
    submission.message,
    "",
    "The full updated CSV is attached.",
  ].join("\n");

  var attachment = contactsFile.getBlob().setName(CONTACTS_FILE_NAME);
  if (attachment.setContentType) attachment.setContentType("text/csv;charset=utf-8");

  MailApp.sendEmail({
    to: notifyEmail,
    subject: subject,
    body: body,
    replyTo: submission.email,
    attachments: [attachment],
  });
}

function jsonResponse_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function errorMessage_(error) {
  if (error && error.message) return String(error.message);
  return String(error || "Unknown error.");
}

function logError_(context, error) {
  if (typeof console !== "undefined" && console.error) {
    console.error(context + ": " + errorMessage_(error));
    if (error && error.stack) console.error(error.stack);
  }
}
