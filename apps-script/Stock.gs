/**
 * NGASIRAN POS - Google Apps Script Backend (Stock.gs)
 * Phase 2: Inventory Management, Recipe Composition, and Computed Menu Stock
 */

function getStokBahanAction(session) {
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var bahanSheet = ss.getSheetByName("Bahan");
  var katSheet = ss.getSheetByName("KategoriBahan");
  var logSheet = ss.getSheetByName("StokLog");
  var compSheet = ss.getSheetByName("Komposisi");

  var katData = katSheet.getDataRange().getValues();
  var katMap = {};
  var categories = [];
  for (var k = 1; k < katData.length; k++) {
    var c = { id: katData[k][0], nama: katData[k][1] };
    categories.push(c);
    katMap[c.id] = c.nama;
  }

  var bahanData = bahanSheet.getDataRange().getValues();
  var bahan = [];
  for (var b = 1; b < bahanData.length; b++) {
    var bCatId = bahanData[b][1];
    bahan.push({
      id: bahanData[b][0],
      kategori_id: bCatId,
      kategori_nama: katMap[bCatId] || "",
      nama: bahanData[b][2],
      satuan: bahanData[b][3],
      stok_saat_ini: Number(bahanData[b][4]) || 0,
      batas_minimum: Number(bahanData[b][5]) || 0,
      harga_beli: Number(bahanData[b][6]) || 0,
      isi_kemasan: Number(bahanData[b][7]) || 0
    });
  }

  var compData = compSheet.getDataRange().getValues();
  var komposisi = [];
  for (var cp = 1; cp < compData.length; cp++) {
    komposisi.push({
      id: compData[cp][0],
      menu_id: compData[cp][1],
      bahan_id: compData[cp][2],
      jumlah: Number(compData[cp][3]) || 0,
      satuan: compData[cp][4]
    });
  }

  var logData = logSheet.getDataRange().getValues();
  var logs = [];
  for (var l = 1; l < logData.length; l++) {
    logs.push({
      id: logData[l][0],
      bahan_id: logData[l][1],
      perubahan: Number(logData[l][2]) || 0,
      stok_akhir: Number(logData[l][3]) || 0,
      tipe: logData[l][4],
      keterangan: logData[l][5],
      waktu: logData[l][6],
      petugas_nama: logData[l][7] || ""
    });
  }

  return {
    ok: true,
    data: {
      bahan: bahan,
      categories: categories,
      komposisi: komposisi,
      logs: logs
    }
  };
}

function saveBahanAction(session, payload) {
  if (session.role === "staff") {
    return { ok: false, error: "Hanya Owner dan Admin yang dapat mengelola bahan baku." };
  }

  var b = payload.bahan;
  if (!b || !b.nama || !b.satuan) {
    return { ok: false, error: "Nama dan satuan bahan wajib diisi." };
  }

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var bahanSheet = ss.getSheetByName("Bahan");
  var bahanData = bahanSheet.getDataRange().getValues();

  var targetRow = -1;
  if (b.id) {
    for (var i = 1; i < bahanData.length; i++) {
      if (bahanData[i][0] === b.id) {
        targetRow = i + 1;
        break;
      }
    }
  }

  var id = b.id || "b-" + Utilities.getUuid().substring(0, 8);
  var rowValues = [
    id,
    b.kategori_id || "kb-1",
    b.nama,
    b.satuan,
    typeof b.stok_saat_ini === "number" ? b.stok_saat_ini : 1000,
    typeof b.batas_minimum === "number" ? b.batas_minimum : 200,
    typeof b.harga_beli === "number" ? b.harga_beli : 0,
    typeof b.isi_kemasan === "number" ? b.isi_kemasan : 0
  ];

  if (targetRow > 0) {
    bahanSheet.getRange(targetRow, 1, 1, 8).setValues([rowValues]);
  } else {
    bahanSheet.appendRow(rowValues);
  }

  b.id = id;
  return { ok: true, data: { bahan: b } };
}

function deleteBahanAction(session, payload) {
  if (session.role === "staff") {
    return { ok: false, error: "Hanya Owner dan Admin yang dapat menghapus bahan baku." };
  }

  var id = payload.id;
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var bahanSheet = ss.getSheetByName("Bahan");
  var bahanData = bahanSheet.getDataRange().getValues();

  for (var i = 1; i < bahanData.length; i++) {
    if (bahanData[i][0] === id) {
      bahanSheet.deleteRow(i + 1);
      return { ok: true, data: { id: id } };
    }
  }

  return { ok: false, error: "Bahan baku tidak ditemukan" };
}

function adjustStokBahanAction(session, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var bahanId = payload.bahan_id;
    var delta = Number(payload.perubahan);
    var tipe = payload.tipe;
    var keterangan = payload.keterangan || "Penyesuaian stok";

    if (isNaN(delta) || delta === 0) {
      return { ok: false, error: "Jumlah mutasi tidak valid." };
    }

    var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
    var bahanSheet = ss.getSheetByName("Bahan");
    var logSheet = ss.getSheetByName("StokLog");

    var bahanData = bahanSheet.getDataRange().getValues();
    var targetRow = -1;
    var currentStok = 0;
    var bahanNama = "";

    for (var i = 1; i < bahanData.length; i++) {
      if (bahanData[i][0] === bahanId) {
        targetRow = i + 1;
        currentStok = Number(bahanData[i][4]) || 0;
        bahanNama = bahanData[i][2];
        break;
      }
    }

    if (targetRow === -1) {
      return { ok: false, error: "Bahan baku tidak ditemukan." };
    }

    var newStok = currentStok + delta;
    bahanSheet.getRange(targetRow, 5).setValue(newStok);

    var logId = "log-" + Utilities.getUuid().substring(0, 8);
    logSheet.appendRow([
      logId,
      bahanId,
      delta,
      newStok,
      tipe || (delta > 0 ? "masuk" : "penyesuaian"),
      keterangan,
      new Date().toISOString(),
      session.user.name
    ]);

    return {
      ok: true,
      data: {
        bahan_id: bahanId,
        stok_akhir: newStok
      }
    };
  } finally {
    lock.releaseLock();
  }
}

function saveKomposisiAction(session, payload) {
  if (session.role === "staff") {
    return { ok: false, error: "Hanya Owner dan Admin yang dapat mengatur formula resep." };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var menuId = payload.menu_id;
    var items = payload.items; // [{ bahan_id, jumlah, satuan }]

    if (!menuId || !Array.isArray(items)) {
      return { ok: false, error: "Data resep komposisi tidak valid." };
    }

    var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
    var compSheet = ss.getSheetByName("Komposisi");
    var compData = compSheet.getDataRange().getValues();

    // Remove existing rows for this menu_id in reverse
    for (var i = compData.length - 1; i >= 1; i--) {
      if (compData[i][1] === menuId) {
        compSheet.deleteRow(i + 1);
      }
    }

    // Append new rows
    for (var j = 0; j < items.length; j++) {
      var item = items[j];
      var compId = "c-" + menuId + "-" + j;
      compSheet.appendRow([
        compId,
        menuId,
        item.bahan_id,
        Number(item.jumlah) || 0,
        item.satuan || "pcs"
      ]);
    }

    return { ok: true, data: { menu_id: menuId, items: items } };
  } finally {
    lock.releaseLock();
  }
}

function saveKategoriBahanAction(session, payload) {
  if (session.role === "staff") {
    return { ok: false, error: "Hanya Owner dan Admin yang dapat menambah kategori bahan." };
  }

  var nama = payload && payload.nama ? payload.nama.toString().trim() : "";
  if (!nama) {
    return { ok: false, error: "Nama kategori bahan wajib diisi." };
  }

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var katSheet = ss.getSheetByName("KategoriBahan");
  if (!katSheet) {
    katSheet = ss.insertSheet("KategoriBahan");
    katSheet.appendRow(["id", "nama"]);
  }

  var id = "kb-" + Utilities.getUuid().substring(0, 8);
  katSheet.appendRow([id, nama]);

  return { ok: true, data: { category: { id: id, nama: nama } } };
}
