/**
 * 4BGRUP İŞ SAĞLIĞI VE GÜVENLİĞİ - GOOGLE DRIVE BULUT SUNUCU SERVİSİ
 * Bu betik kendi Google hesabınızın Drive alanında otomatik olarak
 * "4BGrup_ISG_Saha_Sunucu" klasörünü, canlı JSON veritabanını ve müşteri
 * bazlı Resmi A4 Rapor arşiv klasörlerini oluşturup yönetir.
 */
var ROOT_FOLDER_NAME = "4BGrup_ISG_Saha_Sunucu";
var DB_FILE_NAME = "4bgrup_canli_veritabani.json";
var REPORTS_FOLDER_NAME = "Resmi_A4_Raporlar";

function getOrCreateSubFolder_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

function getServerRoot_() {
  var it = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  var root = it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_FOLDER_NAME);
  var reports = getOrCreateSubFolder_(root, REPORTS_FOLDER_NAME);
  return { root: root, reports: reports };
}

function readDatabase_(root) {
  var files = root.getFilesByName(DB_FILE_NAME);
  if (!files.hasNext()) return null;
  var content = files.next().getBlob().getDataAsString("UTF-8");
  if (!content) return null;
  return JSON.parse(content);
}

function writeDatabase_(root, dataObj) {
  var jsonStr = JSON.stringify(dataObj, null, 2);
  var files = root.getFilesByName(DB_FILE_NAME);
  if (files.hasNext()) {
    files.next().setContent(jsonStr);
  } else {
    root.createFile(DB_FILE_NAME, jsonStr, MimeType.PLAIN_TEXT);
  }
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    var dirs = getServerRoot_();
    var db = readDatabase_(dirs.root);
    return jsonResponse_({
      ok: true,
      service: "4BGrup Google Drive Sunucusu Aktif",
      folderUrl: dirs.root.getUrl(),
      hasData: Boolean(db),
      updatedAt: db ? db.updatedAt : null
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents || "{}");
    var action = body.action || "ping";
    var dirs = getServerRoot_();
    var existingDb = readDatabase_(dirs.root);

    if (existingDb && existingDb.serverSecret && body.secret !== existingDb.serverSecret) {
      return jsonResponse_({ ok: false, error: "Drive Sunucu Güvenlik Anahtarı hatalı!" });
    }

    if (action === "ping") {
      return jsonResponse_({
        ok: true,
        folderUrl: dirs.root.getUrl(),
        reportsFolderUrl: dirs.reports.getUrl(),
        hasData: Boolean(existingDb),
        updatedAt: existingDb ? existingDb.updatedAt : null
      });
    }

    if (action === "pull") {
      return jsonResponse_({
        ok: true,
        folderUrl: dirs.root.getUrl(),
        data: existingDb
      });
    }

    if (action === "push") {
      var payload = body.payload || {};
      payload.serverSecret = body.secret || "";
      payload.updatedAt = new Date().toISOString();
      writeDatabase_(dirs.root, payload);
      return jsonResponse_({
        ok: true,
        folderUrl: dirs.root.getUrl(),
        updatedAt: payload.updatedAt
      });
    }

    if (action === "uploadReport") {
      var compName = (body.companyName || "Genel_Raporlar").replace(/[\\/:*?"<>|]/g, "_");
      var compFolder = getOrCreateSubFolder_(dirs.reports, compName);
      var fileName = (body.fileName || ("4BGrup_Rapor_" + Date.now())) + ".html";
      var file = compFolder.createFile(fileName, body.htmlContent || "", MimeType.HTML);
      try {
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (permErr) {}
      return jsonResponse_({
        ok: true,
        fileId: file.getId(),
        fileUrl: file.getUrl(),
        folderUrl: compFolder.getUrl()
      });
    }

    return jsonResponse_({ ok: false, error: "Bilinmeyen işlem: " + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}