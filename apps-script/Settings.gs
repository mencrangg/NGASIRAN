/**
 * NGASIRAN POS - Google Apps Script Backend (Settings.gs)
 * Business Settings, Receipt Layout, and Owner-Only PIN Security
 */

function getPengaturanAction(session) {
  var cacheKey = tenantCacheKey("settings", session);
  var cached = getCachedJson(cacheKey);
  if (cached) return { ok: true, data: { settings: cached } };

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var pengaturanSheet = ss.getSheetByName("Pengaturan");
  var row = pengaturanSheet.getRange(2, 1, 1, Math.max(12, pengaturanSheet.getLastColumn())).getValues()[0];

  var settings = {
    nama_usaha: row[0] || session.tenant.name,
    alamat: row[1] || "",
    telepon: row[2] || "",
    pajak_persen: Number(row[3]) || 0,
    pajak_aktif: Boolean(row[4]),
    header_struk: row[5] || "",
    footer_struk: row[6] || "",
    ukuran_kertas: row[7] || "58mm",
    ukuran_font_nama: row[10] || "sedang",
    ukuran_font_isi: row[11] || "sedang",
    pin_configured: Boolean(row[8])
  };

  putCachedJson(cacheKey, settings, 300);
  return { ok: true, data: { settings: settings } };
}

function updatePengaturanAction(session, payload) {
  // Staff cannot edit business settings
  if (session.role === "staff") {
    return { ok: false, error: "Akses ditolak: Hanya Owner dan Admin yang dapat mengubah pengaturan." };
  }

  var s = payload.settings;
  if (!s) return { ok: false, error: "Data pengaturan kosong" };

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var pengaturanSheet = ss.getSheetByName("Pengaturan");

  // Keep existing PIN hash and salt in columns 9 and 10.
  var existingPinHash = pengaturanSheet.getRange(2, 9).getValue();
  var existingPinSalt = pengaturanSheet.getRange(2, 10).getValue();
  var headers = pengaturanSheet.getRange(1, 1, 1, Math.max(12, pengaturanSheet.getLastColumn())).getValues()[0];
  if (headers.indexOf("ukuran_font_nama") === -1) pengaturanSheet.getRange(1, pengaturanSheet.getLastColumn() + 1).setValue("ukuran_font_nama");
  if (headers.indexOf("ukuran_font_isi") === -1) pengaturanSheet.getRange(1, pengaturanSheet.getLastColumn() + 1).setValue("ukuran_font_isi");

  pengaturanSheet.getRange(2, 1, 1, 12).setValues([[
    s.nama_usaha || session.tenant.name,
    s.alamat || "",
    s.telepon || "",
    s.pajak_persen || 0,
    s.pajak_aktif !== false,
    s.header_struk || "",
    s.footer_struk || "",
    s.ukuran_kertas || "58mm",
    existingPinHash,
    existingPinSalt,
    s.ukuran_font_nama || "sedang",
    s.ukuran_font_isi || "sedang"
  ]]);

  clearCached(tenantCacheKey("settings", session));
  return { ok: true, data: { settings: s } };
}

function verifyPinAction(session, payload) {
  var pin = payload.pin;
  if (!pin) return { ok: false, error: "PIN kosong" };

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var pengaturanSheet = ss.getSheetByName("Pengaturan");
  var storedHash = pengaturanSheet.getRange(2, 9).getValue();
  var storedSalt = pengaturanSheet.getRange(2, 10).getValue();

  if (hashWithSalt(pin, storedSalt) === storedHash) {
    return { ok: true, data: { verified: true } };
  } else {
    return { ok: false, error: "PIN Supervisor salah. Hubungi Owner." };
  }
}

function changePinAction(session, payload) {
  // Only the Owner can change the master supervisor PIN
  if (session.role !== "owner") {
    return { ok: false, error: "Akses ditolak: Hanya Owner yang berhak mengganti PIN Supervisor." };
  }

  var currentPassword = payload.current_password;
  var newPin = payload.new_pin;

  if (!newPin || newPin.length < 4 || newPin.length > 6) {
    return { ok: false, error: "PIN harus 4 sampai 6 digit angka." };
  }

  // Verify owner password from master database
  var master = getMasterSpreadsheet();
  var usersSheet = master.getSheetByName("Users");
  var usersData = usersSheet.getDataRange().getValues();

  var isPasswordValid = false;
  for (var i = 1; i < usersData.length; i++) {
    if (usersData[i][0] === session.user.id) {
      var passHash = usersData[i][4];
      var salt = usersData[i][5];
      if (hashWithSalt(currentPassword, salt) === passHash) {
        isPasswordValid = true;
      }
      break;
    }
  }

  if (!isPasswordValid) {
    return { ok: false, error: "Password akun Owner salah." };
  }

  // Update PIN hash & new salt in tenant's Pengaturan sheet
  var newSalt = generateRandomSalt();
  var newPinHash = hashWithSalt(newPin, newSalt);

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var pengaturanSheet = ss.getSheetByName("Pengaturan");
  pengaturanSheet.getRange(2, 9).setValue(newPinHash);
  pengaturanSheet.getRange(2, 10).setValue(newSalt);
  clearCached(tenantCacheKey("settings", session));

  return { ok: true, data: { message: "PIN Supervisor berhasil diperbarui." } };
}
