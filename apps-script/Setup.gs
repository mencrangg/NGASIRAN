/**
 * NGASIRAN POS - Google Apps Script Backend (Setup.gs)
 * Automatic Multi-Tenant Database Initialization
 */

// Key for Master Spreadsheet in Script Properties
var MASTER_SPREADSHEET_ID_KEY = "MASTER_SPREADSHEET_ID";

/**
 * Run this function once from the Apps Script editor to initialize the Master Spreadsheet.
 */
function initialSetupMaster() {
  var props = PropertiesService.getScriptProperties();
  var masterId = props.getProperty(MASTER_SPREADSHEET_ID_KEY);

  var masterSheet;
  if (masterId) {
    try {
      masterSheet = SpreadsheetApp.openById(masterId);
    } catch (e) {
      masterSheet = null;
    }
  }

  if (!masterSheet) {
    masterSheet = SpreadsheetApp.create("NGASIRAN_MASTER_DATABASE");
    masterId = masterSheet.getId();
    props.setProperty(MASTER_SPREADSHEET_ID_KEY, masterId);
    Logger.log("Master Spreadsheet Created with ID: " + masterId);
  }

  // 1. Sheet: Tenants
  var tenantsSheet = getOrCreateSheet(masterSheet, "Tenants");
  tenantsSheet.getRange(1, 1, 1, 6).setValues([[
    "tenant_id", "code", "name", "owner_email", "spreadsheet_id", "created_at"
  ]]);

  // 2. Sheet: Users
  var usersSheet = getOrCreateSheet(masterSheet, "Users");
  usersSheet.getRange(1, 1, 1, 8).setValues([[
    "user_id", "tenant_id", "name", "email", "password_hash", "password_salt", "role", "is_active"
  ]]);

  // 3. Sheet: Sessions
  var sessionsSheet = getOrCreateSheet(masterSheet, "Sessions");
  sessionsSheet.getRange(1, 1, 1, 6).setValues([[
    "token", "user_id", "tenant_id", "role", "expires_at", "created_at"
  ]]);

  // Remove default "Sheet1" if present
  var defaultSheet = masterSheet.getSheetByName("Sheet1");
  if (defaultSheet && masterSheet.getSheets().length > 1) {
    masterSheet.deleteSheet(defaultSheet);
  }

  Logger.log("Setup Master completed successfully!");
}

function getMasterSpreadsheet() {
  var props = PropertiesService.getScriptProperties();
  var masterId = props.getProperty(MASTER_SPREADSHEET_ID_KEY);
  if (!masterId) {
    throw new Error("Master Spreadsheet ID not set. Please run initialSetupMaster() first.");
  }
  return SpreadsheetApp.openById(masterId);
}

function tenantCacheKey(prefix, session) {
  return prefix + ":" + session.tenantSpreadsheetId;
}

function getCachedJson(key) {
  try {
    var raw = CacheService.getScriptCache().get(key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function putCachedJson(key, value, seconds) {
  try {
    var raw = JSON.stringify(value);
    if (raw.length <= 90000) CacheService.getScriptCache().put(key, raw, seconds);
  } catch (e) {}
}

function clearCached(key) {
  CacheService.getScriptCache().remove(key);
}

/**
 * Creates a dedicated Google Spreadsheet for a new Tenant with all 18 sheets.
 */
function createTenantSpreadsheet(tenantName, ownerEmail) {
  var newSheet = SpreadsheetApp.create("NGASIRAN - " + tenantName);
  var spreadsheetId = newSheet.getId();

  var sheetSchemas = {
    "Menu": ["id", "kategori_id", "nama", "harga", "deskripsi", "gambar", "tersedia", "stok"],
    "KategoriMenu": ["id", "nama", "urutan"],
    "Bahan": ["id", "kategori_id", "nama", "satuan", "stok_saat_ini", "batas_minimum", "harga_beli", "isi_kemasan", "harga_rata_rata"],
    "KategoriBahan": ["id", "nama"],
    "SatuanBahan": ["nama"],
    "StokOperasional": ["id", "kategori_id", "nama", "satuan", "stok_saat_ini", "batas_minimum"],
    "KategoriOperasional": ["id", "nama"],
    "StokOperasionalLog": ["id", "item_id", "perubahan", "stok_akhir", "tipe", "keterangan", "waktu", "petugas_nama"],
    "Komposisi": ["id", "menu_id", "bahan_id", "jumlah", "satuan"],
    "Orders": ["id", "nomor_struk", "tipe", "nomor_meja", "nama_pelanggan", "status", "subtotal", "pajak_nominal", "diskon_nominal", "total", "waktu_pesan", "kasir_nama", "sumber"],
    "OrderItems": ["id", "order_id", "menu_id", "menu_nama", "harga", "qty", "subtotal", "catatan"],
    "Pembayaran": ["id", "order_id", "metode", "subtotal", "pajak_persen", "pajak_nominal", "diskon_nominal", "total_bayar", "uang_diterima", "kembalian", "waktu_bayar", "kasir_nama"],
    "VoidRefundLog": ["id", "order_id", "tipe", "alasan", "nominal", "petugas_nama", "waktu"],
    "Pengeluaran": ["id", "kategori_id", "keterangan", "nominal", "tanggal", "petugas_nama"],
    "KategoriPengeluaran": ["id", "nama"],
    "Shift": ["id", "nama", "jam_mulai", "jam_selesai"],
    "JadwalMinggu": ["id", "hari", "tanggal", "shift_id", "shift_nama", "user_id", "user_name"],
    "TugasMasak": ["id", "hari", "tanggal", "user_id", "user_name", "catatan", "waktu_target"],
    "ChecklistKategori": ["id", "nama"],
    "ChecklistTugas": ["id", "kategori_id", "judul"],
    "ChecklistLog": ["id", "tugas_id", "tanggal", "selesai", "petugas_nama", "waktu_selesai"],
    "Pengaturan": ["nama_usaha", "alamat", "telepon", "pajak_persen", "pajak_aktif", "header_struk", "footer_struk", "ukuran_kertas", "pin_hash", "pin_salt", "ukuran_font_nama", "ukuran_font_isi"],
    "StokLog": ["id", "bahan_id", "perubahan", "stok_akhir", "tipe", "keterangan", "waktu", "petugas_nama", "nomor_nota", "supplier", "harga_total", "harga_per_satuan", "referensi"]
  };

  // Create and header all sheets
  for (var sheetName in sheetSchemas) {
    var ws = getOrCreateSheet(newSheet, sheetName);
    var headers = sheetSchemas[sheetName];
    ws.getRange(1, 1, 1, headers.length).setValues([headers]);
    ws.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  }

  // Remove default sheet
  var defaultSheet = newSheet.getSheetByName("Sheet1");
  if (defaultSheet && newSheet.getSheets().length > 1) {
    newSheet.deleteSheet(defaultSheet);
  }

  // Seed Initial Pengaturan
  var salt = generateRandomSalt();
  var defaultPin = "123456";
  var pinHash = hashWithSalt(defaultPin, salt);

  var pengaturanSheet = newSheet.getSheetByName("Pengaturan");
  pengaturanSheet.getRange(2, 1, 1, 10).setValues([[
    tenantName,
    "Alamat Usaha",
    "0812-0000-0000",
    10,
    true,
    "Selamat Menikmati",
    "Terima kasih atas kunjungannya",
    "58mm",
    pinHash,
    salt
  ]]);

  // Seed Categories
  var katSheet = newSheet.getSheetByName("KategoriMenu");
  katSheet.getRange(2, 1, 5, 3).setValues([
    ["cat-1", "Signature Coffee", 1],
    ["cat-2", "Manual Brew", 2],
    ["cat-3", "Non-Coffee", 3],
    ["cat-4", "Camilan & Toast", 4],
    ["cat-5", "Makanan Berat", 5]
  ]);

  // Seed Sample Menu
  var menuSheet = newSheet.getSheetByName("Menu");
  menuSheet.getRange(2, 1, 2, 8).setValues([
    ["menu-1", "cat-1", "Es Kopi Susu Aren", 22000, "Espresso dengan gula aren organik", "☕", true, 50],
    ["menu-2", "cat-4", "Roti Bakar Srikaya", 20000, "Brioche panggang selai pontianak", "🍞", true, 30]
  ]);

  return spreadsheetId;
}

function getOrCreateSheet(spreadsheet, name) {
  var sheet = spreadsheet.getSheetByName(name);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(name);
  }
  return sheet;
}

/**
 * Helper to safely resolve and open a Tenant Spreadsheet.
 * Accepts either a spreadsheet ID string or a session object.
 */
function getTenantSpreadsheet(idOrSession) {
  if (!idOrSession) {
    throw new Error("ID Spreadsheet tenant tidak ditemukan.");
  }
  var id = (typeof idOrSession === "object" && idOrSession !== null)
    ? (idOrSession.tenantSpreadsheetId || (idOrSession.tenant && idOrSession.tenant.spreadsheet_id))
    : idOrSession;
  if (!id) {
    throw new Error("Spreadsheet ID tidak valid.");
  }
  return SpreadsheetApp.openById(id);
}

/**
 * Reads all rows from a sheet as an array of objects keyed by the headers in row 1.
 */
function getSheetDataAsObjects(sheet) {
  if (!sheet) return [];
  var lastRow = sheet.getLastRow();
  var lastCol = sheet.getLastColumn();
  if (lastRow < 2 || lastCol < 1) return [];

  var data = sheet.getRange(1, 1, lastRow, lastCol).getValues();
  var headers = data[0].map(function(h) { return String(h).trim(); });
  var rows = [];

  for (var r = 1; r < data.length; r++) {
    var rowObj = {};
    var hasValue = false;
    for (var c = 0; c < headers.length; c++) {
      var val = data[r][c];
      if (val !== "" && val !== null && val !== undefined) {
        hasValue = true;
      }
      rowObj[headers[c]] = val;
    }
    if (hasValue) {
      rows.push(rowObj);
    }
  }
  return rows;
}

