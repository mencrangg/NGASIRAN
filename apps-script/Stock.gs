/**
 * NGASIRAN POS - Google Apps Script Backend (Stock.gs)
 * Phase 2: Inventory Management, Recipe Composition, and Computed Menu Stock
 */

function ensureStockHeaders(sheet, headers) {
  var current = sheet.getLastColumn() ? sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0] : [];
  for (var i = 0; i < headers.length; i++) {
    if (!current[i]) sheet.getRange(1, i + 1).setValue(headers[i]);
  }
}

function getStokBahanAction(session, payload) {
  payload = payload || {};
  var cacheKey = tenantCacheKey("stok-master", session);
  var master = getCachedJson(cacheKey);
  var ss, logSheet;

  if (!master) {
    ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
    var bahanSheet = ss.getSheetByName("Bahan");
    var katSheet = ss.getSheetByName("KategoriBahan");
    var satuanSheet = ss.getSheetByName("SatuanBahan") || ss.insertSheet("SatuanBahan");
    logSheet = ss.getSheetByName("StokLog");
    var compSheet = ss.getSheetByName("Komposisi");
    ensureStockHeaders(satuanSheet, ["nama"]);
    ensureStockHeaders(bahanSheet, ["id", "kategori_id", "nama", "satuan", "stok_saat_ini", "batas_minimum", "harga_beli", "isi_kemasan", "harga_rata_rata"]);
    ensureStockHeaders(logSheet, ["id", "bahan_id", "perubahan", "stok_akhir", "tipe", "keterangan", "waktu", "petugas_nama", "nomor_nota", "supplier", "harga_total", "harga_per_satuan", "referensi"]);

    var katData = katSheet.getDataRange().getValues();
    var katMap = {}, categories = [];
    for (var k = 1; k < katData.length; k++) {
      var c = { id: katData[k][0], nama: katData[k][1] };
      categories.push(c);
      katMap[c.id] = c.nama;
    }

    var satuan = ["gram", "ml", "pcs", "lembar", "porsi", "shot"];
    if (satuanSheet.getLastRow() > 1) {
      var savedSatuan = satuanSheet.getRange(2, 1, satuanSheet.getLastRow() - 1, 1).getValues();
      for (var s = 0; s < savedSatuan.length; s++) {
        var value = String(savedSatuan[s][0] || "").trim();
        if (value && satuan.indexOf(value) === -1) satuan.push(value);
      }
    }

    var bahanData = bahanSheet.getDataRange().getValues(), bahan = [];
    for (var b = 1; b < bahanData.length; b++) {
      var bCatId = bahanData[b][1];
      bahan.push({ id: bahanData[b][0], kategori_id: bCatId, kategori_nama: katMap[bCatId] || "", nama: bahanData[b][2], satuan: bahanData[b][3], stok_saat_ini: Number(bahanData[b][4]) || 0, batas_minimum: Number(bahanData[b][5]) || 0, harga_beli: Number(bahanData[b][6]) || 0, isi_kemasan: Number(bahanData[b][7]) || 0, harga_rata_rata: Number(bahanData[b][8]) || 0 });
    }

    var compData = compSheet.getDataRange().getValues(), komposisi = [];
    for (var cp = 1; cp < compData.length; cp++) komposisi.push({ id: compData[cp][0], menu_id: compData[cp][1], bahan_id: compData[cp][2], jumlah: Number(compData[cp][3]) || 0, satuan: compData[cp][4] });
    categories.sort(function(a, b) { return String(a.nama).localeCompare(String(b.nama), 'id'); });
    satuan.sort(function(a, b) { return String(a).localeCompare(String(b), 'id'); });
    bahan.sort(function(a, b) { return String(a.nama).localeCompare(String(b.nama), 'id'); });
    master = { bahan: bahan, categories: categories, satuan: satuan, komposisi: komposisi };
    putCachedJson(cacheKey, master, 120);
  }

  if (!logSheet) {
    ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
    logSheet = ss.getSheetByName("StokLog");
  }

  var requestedLimit = Number(payload.log_limit) || 50;
  var logLimit = Math.max(1, Math.min(requestedLimit, 200));
  var logBefore = payload && payload.log_before ? new Date(payload.log_before).getTime() : 0;
  var logFrom = payload && payload.log_from ? String(payload.log_from) : "";
  var logTo = payload && payload.log_to ? String(payload.log_to) : "";
  var logBahanId = payload && payload.log_bahan_id ? String(payload.log_bahan_id) : "";
  // A stock screen only needs recent history; avoid reading an ever-growing log sheet.
  var logRowCount = Math.max(0, logSheet.getLastRow() - 1);
  if (logBahanId || logFrom || logTo) logLimit = logRowCount;
  var logReadCount = (logBahanId || logFrom || logTo) ? logRowCount : Math.min(logRowCount, Math.max(logLimit * 4, 200));
  var logData = logReadCount ? logSheet.getRange(logSheet.getLastRow() - logReadCount + 1, 1, logReadCount, 13).getValues() : [];
  var logs = [];

  // Read newest first and stop at the requested page size.
  for (var l = logData.length - 1; l >= 0 && logs.length < logLimit; l--) {
    var waktu = logData[l][6];
    var waktuMs = new Date(waktu).getTime();
    var dateKey = Utilities.formatDate(new Date(waktu), "Asia/Jakarta", "yyyy-MM-dd");
    if (logBahanId && String(logData[l][1]) !== logBahanId) continue;
    if (logBefore && waktuMs >= logBefore) continue;
    if (logFrom && dateKey < logFrom) continue;
    if (logTo && dateKey > logTo) continue;
    logs.push({
      id: logData[l][0],
      bahan_id: logData[l][1],
      perubahan: Number(logData[l][2]) || 0,
      stok_akhir: Number(logData[l][3]) || 0,
      tipe: logData[l][4],
      keterangan: logData[l][5],
      waktu: waktu,
      petugas_nama: logData[l][7] || "",
      nomor_nota: logData[l][8] || "",
      supplier: logData[l][9] || "",
      harga_total: Number(logData[l][10]) || 0,
      harga_per_satuan: Number(logData[l][11]) || 0,
      referensi: logData[l][12] || ""
    });
  }

  return {
    ok: true,
    data: {
      bahan: master.bahan,
      categories: master.categories,
      satuan: master.satuan,
      komposisi: master.komposisi,
      logs: logs,
      log_bahan_id: logBahanId,
      log_range_applied: !!(logFrom || logTo),
      next_log_before: logs.length > 0 && logs.length === logLimit ? logs[logs.length - 1].waktu : ""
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

  ensureStockHeaders(bahanSheet, ["id", "kategori_id", "nama", "satuan", "stok_saat_ini", "batas_minimum", "harga_beli", "isi_kemasan", "harga_rata_rata"]);
  var id = b.id || "b-" + Utilities.getUuid().substring(0, 8);
  var hargaRataRata = targetRow > 0 ? Number(bahanData[targetRow - 1][8]) || 0 : 0;
  var rowValues = [
    id,
    b.kategori_id || "kb-1",
    b.nama,
    b.satuan,
    typeof b.stok_saat_ini === "number" ? b.stok_saat_ini : 1000,
    typeof b.batas_minimum === "number" ? b.batas_minimum : 200,
    typeof b.harga_beli === "number" ? b.harga_beli : 0,
    typeof b.isi_kemasan === "number" ? b.isi_kemasan : 0,
    hargaRataRata
  ];

  if (targetRow > 0) {
    bahanSheet.getRange(targetRow, 1, 1, 9).setValues([rowValues]);
  } else {
    bahanSheet.appendRow(rowValues);
  }

  b.id = id;
  clearCached(tenantCacheKey("stok-master", session));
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
      clearCached(tenantCacheKey("stok-master", session));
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
    var alasan = payload.alasan || "";
    var keterangan = payload.keterangan || "";

    if (isNaN(delta) || delta === 0) {
      return { ok: false, error: "Jumlah mutasi tidak valid." };
    }
    if (delta < 0 && (!alasan.trim() || !keterangan.trim())) {
      return { ok: false, error: "Alasan dan catatan wajib diisi untuk pengurangan manual." };
    }

    var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
    var bahanSheet = ss.getSheetByName("Bahan");
    var logSheet = ss.getSheetByName("StokLog");
    ensureStockHeaders(bahanSheet, ["id", "kategori_id", "nama", "satuan", "stok_saat_ini", "batas_minimum", "harga_beli", "isi_kemasan", "harga_rata_rata"]);
    ensureStockHeaders(logSheet, ["id", "bahan_id", "perubahan", "stok_akhir", "tipe", "keterangan", "waktu", "petugas_nama", "nomor_nota", "supplier", "harga_total", "harga_per_satuan", "referensi"]);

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
      delta < 0 ? alasan + ": " + keterangan : (keterangan || "Penambahan stok manual"),
      new Date().toISOString(),
      session.user.name, "", "", 0, Number(bahanData[targetRow - 1][8]) || 0, ""
    ]);

    clearCached(tenantCacheKey("stok-master", session));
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

function saveSatuanBahanAction(session, payload) {
  if (session.user.role === "staff" || session.role === "staff") {
    return { ok: false, error: "Hanya Owner dan Admin yang dapat menambah satuan." };
  }
  var nama = payload && payload.nama ? String(payload.nama).trim().toLowerCase() : "";
  if (!nama) return { ok: false, error: "Nama satuan wajib diisi." };

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var sheet = ss.getSheetByName("SatuanBahan") || ss.insertSheet("SatuanBahan");
  ensureStockHeaders(sheet, ["nama"]);
  var values = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues() : [];
  for (var i = 0; i < values.length; i++) {
    if (String(values[i][0]).trim().toLowerCase() === nama) return { ok: true, data: { satuan: nama } };
  }
  sheet.appendRow([nama]);
  clearCached(tenantCacheKey("stok-master", session));
  return { ok: true, data: { satuan: nama } };
}

function saveNotaPembelianAction(session, payload) {
  if (session.user.role === "staff" || session.role === "staff") {
    return { ok: false, error: "Hanya Owner dan Admin yang dapat mencatat pembelian." };
  }

  var nota = payload && payload.nota;
  if (!nota || !Array.isArray(nota.items) || !nota.items.length) {
    return { ok: false, error: "Isi minimal satu barang pada nota pembelian." };
  }

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var bahanSheet = ss.getSheetByName("Bahan");
  var logSheet = ss.getSheetByName("StokLog");
  ensureStockHeaders(bahanSheet, ["id", "kategori_id", "nama", "satuan", "stok_saat_ini", "batas_minimum", "harga_beli", "isi_kemasan", "harga_rata_rata"]);
  ensureStockHeaders(logSheet, ["id", "bahan_id", "perubahan", "stok_akhir", "tipe", "keterangan", "waktu", "petugas_nama", "nomor_nota", "supplier", "harga_total", "harga_per_satuan", "referensi"]);

  var bahanData = bahanSheet.getDataRange().getValues();
  var bahanRows = {};
  for (var r = 1; r < bahanData.length; r++) bahanRows[bahanData[r][0]] = r;

  // Validate and merge duplicate bahan before any sheet mutation.
  var pembelian = {};
  for (var n = 0; n < nota.items.length; n++) {
    var item = nota.items[n];
    var jumlah = Number(item.jumlah);
    var hargaTotal = Number(item.harga_total);
    if (!item.bahan_id || jumlah <= 0 || hargaTotal < 0 || bahanRows[item.bahan_id] === undefined) {
      return { ok: false, error: "Data bahan, jumlah, dan harga nota wajib valid." };
    }
    if (!pembelian[item.bahan_id]) pembelian[item.bahan_id] = { jumlah: 0, harga_total: 0 };
    pembelian[item.bahan_id].jumlah += jumlah;
    pembelian[item.bahan_id].harga_total += hargaTotal;
  }

  var now = nota.tanggal || new Date().toISOString();
  var nomorNota = nota.nomor_nota || "NOTA-" + new Date().getTime();
  var supplier = nota.supplier || "-";
  var saved = [];
  var logRows = [];

  for (var bahanId in pembelian) {
    var row = bahanRows[bahanId];
    var totalJumlah = pembelian[bahanId].jumlah;
    var totalHarga = pembelian[bahanId].harga_total;
    var stokLama = Number(bahanData[row][4]) || 0;
    var hargaRataLama = Number(bahanData[row][8]) || 0;
    var hargaPerSatuan = totalHarga / totalJumlah;
    var stokBaru = stokLama + totalJumlah;
    var hargaRataBaru = ((Math.max(stokLama, 0) * hargaRataLama) + totalHarga) / (Math.max(stokLama, 0) + totalJumlah);

    bahanData[row][4] = stokBaru;
    bahanData[row][6] = totalHarga;
    bahanData[row][7] = totalJumlah;
    bahanData[row][8] = hargaRataBaru;
    logRows.push([
      "log-" + Utilities.getUuid().substring(0, 8), bahanId, totalJumlah, stokBaru, "masuk",
      nota.catatan || "Pembelian bahan", now, session.user.name || "Petugas", nomorNota, supplier,
      totalHarga, hargaPerSatuan, nomorNota
    ]);
    saved.push({ bahan_id: bahanId, stok_akhir: stokBaru, harga_rata_rata: hargaRataBaru });
  }

  if (saved.length) bahanSheet.getRange(2, 1, bahanData.length - 1, 9).setValues(bahanData.slice(1));
  if (logRows.length) logSheet.getRange(logSheet.getLastRow() + 1, 1, logRows.length, logRows[0].length).setValues(logRows);
  clearCached(tenantCacheKey("stok-master", session));
  return { ok: true, data: { nomor_nota: nomorNota, items: saved } };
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
    if (items.length) {
      var newRows = [];
      for (var j = 0; j < items.length; j++) {
        var item = items[j];
        newRows.push(["c-" + menuId + "-" + j, menuId, item.bahan_id, Number(item.jumlah) || 0, item.satuan || "pcs"]);
      }
      compSheet.getRange(compSheet.getLastRow() + 1, 1, newRows.length, 5).setValues(newRows);
    }

    clearCached(tenantCacheKey("stok-master", session));
    return { ok: true, data: { menu_id: menuId, items: items } };
  } finally {
    lock.releaseLock();
  }
}

function deleteKategoriBahanAction(session, payload) {
  if (session.role === "staff") return { ok: false, error: "Akses ditolak." };
  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID kategori tidak valid." };
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var bahanSheet = ss.getSheetByName("Bahan");
  var bahanData = bahanSheet ? bahanSheet.getDataRange().getValues() : [];
  var used = 0;
  for (var b = 1; b < bahanData.length; b++) if (bahanData[b][1] === id) used++;
  if (used) return { ok: false, error: "Kategori masih dipakai oleh " + used + " bahan. Pindahkan atau hapus bahan tersebut dahulu." };
  var sheet = ss.getSheetByName("KategoriBahan");
  if (!sheet) return { ok: true, data: { id: id } };
  var rows = sheet.getDataRange().getValues();
  for (var r = 1; r < rows.length; r++) if (rows[r][0] === id) {
    sheet.deleteRow(r + 1);
    clearCached(tenantCacheKey("stok-master", session));
    return { ok: true, data: { id: id } };
  }
  return { ok: false, error: "Kategori tidak ditemukan." };
}

function deleteSatuanBahanAction(session, payload) {
  if (session.role === "staff") return { ok: false, error: "Akses ditolak." };
  var nama = payload && payload.nama ? String(payload.nama).trim() : "";
  if (!nama) return { ok: false, error: "Nama satuan tidak valid." };
  var defaults = ["gram", "ml", "pcs", "lembar", "porsi", "shot"];
  if (defaults.indexOf(nama) !== -1) return { ok: false, error: "Satuan bawaan tidak dapat dihapus." };
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var bahanData = ss.getSheetByName("Bahan").getDataRange().getValues();
  var compSheet = ss.getSheetByName("Komposisi");
  var compData = compSheet ? compSheet.getDataRange().getValues() : [];
  var used = 0;
  for (var b = 1; b < bahanData.length; b++) if (bahanData[b][3] === nama) used++;
  for (var c = 1; c < compData.length; c++) if (compData[c][4] === nama) used++;
  if (used) return { ok: false, error: "Satuan masih dipakai oleh bahan atau resep." };
  var sheet = ss.getSheetByName("SatuanBahan");
  if (!sheet) return { ok: true, data: { nama: nama } };
  var rows = sheet.getDataRange().getValues();
  for (var r = 1; r < rows.length; r++) if (String(rows[r][0]).trim() === nama) {
    sheet.deleteRow(r + 1);
    clearCached(tenantCacheKey("stok-master", session));
    return { ok: true, data: { nama: nama } };
  }
  return { ok: false, error: "Satuan tidak ditemukan." };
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
  clearCached(tenantCacheKey("stok-master", session));

  return { ok: true, data: { category: { id: id, nama: nama } } };
}

function getStokOperasionalAction(session) {
  var cacheKey = tenantCacheKey("stok-operasional", session);
  var cached = getCachedJson(cacheKey);
  if (cached) return { ok: true, data: cached };

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var itemSheet = ss.getSheetByName("StokOperasional") || ss.insertSheet("StokOperasional");
  var categorySheet = ss.getSheetByName("KategoriOperasional") || ss.insertSheet("KategoriOperasional");
  var logSheet = ss.getSheetByName("StokOperasionalLog") || ss.insertSheet("StokOperasionalLog");
  ensureStockHeaders(itemSheet, ["id", "kategori_id", "nama", "satuan", "stok_saat_ini", "batas_minimum"]);
  ensureStockHeaders(categorySheet, ["id", "nama"]);
  ensureStockHeaders(logSheet, ["id", "item_id", "perubahan", "stok_akhir", "tipe", "keterangan", "waktu", "petugas_nama"]);

  var categoryRows = categorySheet.getDataRange().getValues(), categoryMap = {}, categories = [];
  for (var c = 1; c < categoryRows.length; c++) {
    var category = { id: categoryRows[c][0], nama: categoryRows[c][1] };
    categories.push(category);
    categoryMap[category.id] = category.nama;
  }
  var itemRows = itemSheet.getDataRange().getValues(), items = [];
  for (var i = 1; i < itemRows.length; i++) items.push({ id: itemRows[i][0], kategori_id: itemRows[i][1], kategori_nama: categoryMap[itemRows[i][1]] || "", nama: itemRows[i][2], satuan: itemRows[i][3], stok_saat_ini: Number(itemRows[i][4]) || 0, batas_minimum: Number(itemRows[i][5]) || 0 });

  var logCount = Math.max(0, logSheet.getLastRow() - 1);
  var logRows = logCount ? logSheet.getRange(Math.max(2, logSheet.getLastRow() - 199), 1, Math.min(logCount, 200), 8).getValues() : [], itemMap = {}, logs = [];
  for (var x = 0; x < items.length; x++) itemMap[items[x].id] = items[x].nama;
  for (var l = logRows.length - 1; l >= 0 && logs.length < 50; l--) logs.push({ id: logRows[l][0], bahan_id: logRows[l][1], bahan_nama: itemMap[logRows[l][1]] || "Barang operasional", perubahan: Number(logRows[l][2]) || 0, stok_akhir: Number(logRows[l][3]) || 0, tipe: logRows[l][4], keterangan: logRows[l][5], waktu: logRows[l][6], petugas_nama: logRows[l][7] || "", sumber: "operasional" });
  categories.sort(function(a, b) { return String(a.nama).localeCompare(String(b.nama), "id"); });
  items.sort(function(a, b) { return String(a.nama).localeCompare(String(b.nama), "id"); });
  var data = { items: items, categories: categories, logs: logs };
  putCachedJson(cacheKey, data, 120);
  return { ok: true, data: data };
}

function saveStokOperasionalAction(session, payload) {
  if (session.role === "staff") return { ok: false, error: "Hanya Owner dan Admin yang dapat mengelola stok operasional." };
  var item = payload && payload.item;
  if (!item || !String(item.nama || "").trim() || !String(item.satuan || "").trim()) return { ok: false, error: "Nama dan satuan barang wajib diisi." };
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var sheet = ss.getSheetByName("StokOperasional") || ss.insertSheet("StokOperasional");
  ensureStockHeaders(sheet, ["id", "kategori_id", "nama", "satuan", "stok_saat_ini", "batas_minimum"]);
  var data = sheet.getDataRange().getValues(), targetRow = -1;
  for (var i = 1; i < data.length; i++) if (data[i][0] === item.id) { targetRow = i + 1; break; }
  var id = item.id || "op-" + Utilities.getUuid().substring(0, 8);
  var row = [id, item.kategori_id || "", String(item.nama).trim(), String(item.satuan).trim(), Number(item.stok_saat_ini) || 0, Number(item.batas_minimum) || 0];
  if (targetRow > 0) sheet.getRange(targetRow, 1, 1, 6).setValues([row]); else sheet.appendRow(row);
  clearCached(tenantCacheKey("stok-operasional", session));
  return { ok: true, data: { item: { id: id, kategori_id: row[1], nama: row[2], satuan: row[3], stok_saat_ini: row[4], batas_minimum: row[5] } } };
}

function deleteStokOperasionalAction(session, payload) {
  if (session.role === "staff") return { ok: false, error: "Akses ditolak." };
  var id = payload && payload.id;
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId), sheet = ss.getSheetByName("StokOperasional");
  if (!sheet) return { ok: true, data: { id: id } };
  var data = sheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) if (data[i][0] === id) { sheet.deleteRow(i + 1); clearCached(tenantCacheKey("stok-operasional", session)); return { ok: true, data: { id: id } }; }
  return { ok: false, error: "Barang operasional tidak ditemukan." };
}

function adjustStokOperasionalAction(session, payload) {
  if (session.role === "staff") return { ok: false, error: "Akses ditolak." };
  var id = payload && payload.item_id, delta = Number(payload && payload.perubahan), note = String((payload && payload.keterangan) || "").trim();
  if (!id || !delta || !note) return { ok: false, error: "Jumlah dan catatan wajib diisi." };
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var itemSheet = ss.getSheetByName("StokOperasional"), logSheet = ss.getSheetByName("StokOperasionalLog") || ss.insertSheet("StokOperasionalLog");
  if (!itemSheet) return { ok: false, error: "Barang operasional tidak ditemukan." };
  ensureStockHeaders(logSheet, ["id", "item_id", "perubahan", "stok_akhir", "tipe", "keterangan", "waktu", "petugas_nama"]);
  var data = itemSheet.getDataRange().getValues();
  for (var i = 1; i < data.length; i++) if (data[i][0] === id) {
    var stockAfter = (Number(data[i][4]) || 0) + delta;
    itemSheet.getRange(i + 1, 5).setValue(stockAfter);
    var time = new Date().toISOString();
    logSheet.appendRow(["oplog-" + Utilities.getUuid().substring(0, 8), id, delta, stockAfter, delta > 0 ? "masuk" : "penyesuaian", note, time, session.user.name || "Petugas"]);
    clearCached(tenantCacheKey("stok-operasional", session));
    return { ok: true, data: { item_id: id, stok_akhir: stockAfter, waktu: time } };
  }
  return { ok: false, error: "Barang operasional tidak ditemukan." };
}

function saveKategoriOperasionalAction(session, payload) {
  if (session.role === "staff") return { ok: false, error: "Akses ditolak." };
  var nama = String((payload && payload.nama) || "").trim();
  if (!nama) return { ok: false, error: "Nama kategori wajib diisi." };
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId), sheet = ss.getSheetByName("KategoriOperasional") || ss.insertSheet("KategoriOperasional");
  ensureStockHeaders(sheet, ["id", "nama"]);
  var category = { id: "kop-" + Utilities.getUuid().substring(0, 8), nama: nama };
  sheet.appendRow([category.id, category.nama]);
  clearCached(tenantCacheKey("stok-operasional", session));
  return { ok: true, data: { category: category } };
}

function deleteKategoriOperasionalAction(session, payload) {
  if (session.role === "staff") return { ok: false, error: "Akses ditolak." };
  var id = payload && payload.id;
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId), itemSheet = ss.getSheetByName("StokOperasional"), sheet = ss.getSheetByName("KategoriOperasional");
  var itemRows = itemSheet ? itemSheet.getDataRange().getValues() : [];
  for (var i = 1; i < itemRows.length; i++) if (itemRows[i][1] === id) return { ok: false, error: "Kategori masih dipakai barang operasional." };
  if (!sheet) return { ok: true, data: { id: id } };
  var rows = sheet.getDataRange().getValues();
  for (var r = 1; r < rows.length; r++) if (rows[r][0] === id) { sheet.deleteRow(r + 1); clearCached(tenantCacheKey("stok-operasional", session)); return { ok: true, data: { id: id } }; }
  return { ok: false, error: "Kategori tidak ditemukan." };
}
