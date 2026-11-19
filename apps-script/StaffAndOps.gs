/**
 * NGASIRAN POS - Google Apps Script Backend (StaffAndOps.gs)
 * Phase 4: Kelola Staff, Jadwal Shift Mingguan, Tugas Masak & Checklist Operasional
 */

/**
 * Action: get_staff_list
 * Returns all registered staff users for this tenant from master database
 */
function getStaffListAction(session) {
  var cacheKey = tenantCacheKey("staff", session);
  var cached = getCachedJson(cacheKey);
  if (cached) return { ok: true, data: { users: cached } };

  var masterSS = getMasterSpreadsheet();
  var usersSheet = masterSS.getSheetByName("Users");
  if (!usersSheet || usersSheet.getLastRow() <= 1) {
    return { ok: true, data: { users: [] } };
  }

  var rawUsers = getSheetDataAsObjects(usersSheet);
  var tenantUsers = rawUsers.filter(function(u) {
    return u.tenant_id === session.tenant.id;
  }).map(function(u) {
    return {
      id: u.user_id || u.id,
      tenant_id: u.tenant_id,
      name: u.name,
      email: u.email,
      role: u.role,
      is_active: u.is_active === true || u.is_active === "true",
      created_at: u.created_at || ""
    };
  });

  putCachedJson(cacheKey, tenantUsers, 120);
  return { ok: true, data: { users: tenantUsers } };
}

/**
 * Action: save_staff
 * Restricted: Only Owner and Admin
 */
function saveStaffAction(session, payload) {
  if (session.user.role === "staff") {
    return { ok: false, error: "Akses ditolak: Hanya Owner dan Admin yang dapat mengelola staff." };
  }

  var staff = payload && payload.staff;
  if (!staff || !staff.name || !staff.email) {
    return { ok: false, error: "Nama dan email staff wajib diisi." };
  }

  if (staff.role === "admin" && session.user.role !== "owner") {
    return { ok: false, error: "Hanya Owner yang dapat mengangkat staff menjadi Admin." };
  }

  var masterSS = getMasterSpreadsheet();
  var usersSheet = masterSS.getSheetByName("Users");
  var data = usersSheet.getDataRange().getValues();

  var id = staff.id || "usr-" + Utilities.getUuid().substring(0, 8);
  var email = staff.email.trim().toLowerCase();
  var name = staff.name.trim();
  var role = staff.role || "staff";
  var isActive = staff.is_active !== undefined ? staff.is_active : true;
  var createdAt = staff.created_at || new Date().toISOString();
  var initialPassword = (staff.password && staff.password.trim()) ? staff.password.trim() : "password123";

  if (staff.id) {
    for (var r = 1; r < data.length; r++) {
      if (data[r][0] === staff.id) {
        if (data[r][6] === "owner" && session.user.role !== "owner") {
          return { ok: false, error: "Tidak dapat mengubah data Owner." };
        }
        // Update row: name (col 3), email (col 4), role (col 7), is_active (col 8)
        usersSheet.getRange(r + 1, 3).setValue(name);
        usersSheet.getRange(r + 1, 4).setValue(email);
        usersSheet.getRange(r + 1, 7).setValue(role);
        usersSheet.getRange(r + 1, 8).setValue(isActive);

        // Update password if provided
        if (staff.password && staff.password.trim()) {
          var newSalt = generateRandomSalt();
          var newHash = hashWithSalt(staff.password.trim(), newSalt);
          usersSheet.getRange(r + 1, 5).setValue(newHash);
          usersSheet.getRange(r + 1, 6).setValue(newSalt);
        }

        clearCached(tenantCacheKey("staff", session));
        return {
          ok: true,
          data: { user: { id: staff.id, tenant_id: session.tenant.id, name: name, email: email, role: role, is_active: isActive, created_at: createdAt } }
        };
      }
    }
  }

  // Check unique email
  for (var r = 1; r < data.length; r++) {
    if (data[r][3] && data[r][3].toString().toLowerCase() === email) {
      return { ok: false, error: "Email sudah terdaftar." };
    }
  }

  // Append new user: [user_id, tenant_id, name, email, password_hash, password_salt, role, is_active]
  var salt = generateRandomSalt();
  var passwordHash = hashWithSalt(initialPassword, salt);
  usersSheet.appendRow([id, session.tenant.id, name, email, passwordHash, salt, role, isActive]);

  clearCached(tenantCacheKey("staff", session));
  return {
    ok: true,
    data: { user: { id: id, tenant_id: session.tenant.id, name: name, email: email, role: role, is_active: isActive, created_at: createdAt } }
  };
}

/**
 * Action: toggle_staff_status
 */
function toggleStaffStatusAction(session, payload) {
  if (session.user.role === "staff") {
    return { ok: false, error: "Akses ditolak." };
  }

  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID staff tidak disertakan." };

  var masterSS = getMasterSpreadsheet();
  var usersSheet = masterSS.getSheetByName("Users");
  var data = usersSheet.getDataRange().getValues();

  for (var r = 1; r < data.length; r++) {
    if (data[r][0] === id) {
      if (data[r][6] === "owner") {
        return { ok: false, error: "Akun Owner tidak dapat dinonaktifkan." };
      }
      var currentStatus = data[r][7] === true || data[r][7] === "true";
      var newStatus = !currentStatus;
      usersSheet.getRange(r + 1, 8).setValue(newStatus);
      clearCached(tenantCacheKey("staff", session));
      return { ok: true, data: { id: id, is_active: newStatus } };
    }
  }

  return { ok: false, error: "Staff tidak ditemukan." };
}

/**
 * Action: delete_staff
 */
function deleteStaffAction(session, payload) {
  if (session.user.role !== "owner") {
    return { ok: false, error: "Akses ditolak: Hanya Owner yang dapat menghapus staff." };
  }

  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID staff tidak disertakan." };

  var masterSS = getMasterSpreadsheet();
  var usersSheet = masterSS.getSheetByName("Users");
  var data = usersSheet.getDataRange().getValues();

  for (var r = 1; r < data.length; r++) {
    if (data[r][0] === id) {
      if (data[r][6] === "owner") return { ok: false, error: "Tidak dapat menghapus Owner." };
      usersSheet.deleteRow(r + 1);
      clearCached(tenantCacheKey("staff", session));
      return { ok: true, data: { id: id } };
    }
  }

  return { ok: true, data: { id: id } };
}

/**
 * Action: get_jadwal_data
 */
function getJadwalDataAction(session) {
  var ss = getTenantSpreadsheet(session);
  var shiftSheet = ss.getSheetByName("Shift") || ss.getSheetByName("Shifts");
  var jadwalSheet = ss.getSheetByName("JadwalMinggu");
  var tugasSheet = ss.getSheetByName("TugasMasak");

  var shifts = (shiftSheet && shiftSheet.getLastRow() > 1) ? getSheetDataAsObjects(shiftSheet) : [
    { id: "sh-1", nama: "Shift Pagi (Opening)", jam_mulai: "07:00", jam_selesai: "15:00" },
    { id: "sh-2", nama: "Shift Middle (Rush Hour)", jam_mulai: "11:00", jam_selesai: "19:00" },
    { id: "sh-3", nama: "Shift Sore / Malam (Closing)", jam_mulai: "15:00", jam_selesai: "23:00" }
  ];

  var jadwal = (jadwalSheet && jadwalSheet.getLastRow() > 1) ? getSheetDataAsObjects(jadwalSheet) : [];
  var tugasMasak = (tugasSheet && tugasSheet.getLastRow() > 1) ? getSheetDataAsObjects(tugasSheet) : [];
  jadwal.forEach(function(item) {
    if (item.tanggal instanceof Date) item.tanggal = Utilities.formatDate(item.tanggal, "Asia/Jakarta", "yyyy-MM-dd");
  });
  tugasMasak.forEach(function(item) {
    if (item.tanggal instanceof Date) item.tanggal = Utilities.formatDate(item.tanggal, "Asia/Jakarta", "yyyy-MM-dd");
  });
  var settingsSheet = ss.getSheetByName("Pengaturan");
  var allowedRoles = ["staff"];

  if (settingsSheet) {
    var settingsData = getSheetDataAsObjects(settingsSheet);
    if (settingsData[0] && settingsData[0].jadwal_roles) {
      try {
        var savedRoles = JSON.parse(settingsData[0].jadwal_roles);
        if (Array.isArray(savedRoles)) {
          allowedRoles = savedRoles.filter(function(role) { return role === "staff" || role === "admin"; });
        }
      } catch (e) {}
    }
  }
  if (!allowedRoles.length) allowedRoles = ["staff"];

  var staff = getStaffListAction(session).data.users.filter(function(u) {
    return u.is_active && allowedRoles.indexOf(u.role) !== -1;
  });

  return {
    ok: true,
    data: {
      shifts: shifts,
      jadwal: jadwal,
      tugas_masak: tugasMasak,
      staff: staff,
      allowed_roles: allowedRoles
    }
  };
}

/**
 * Action: save_jadwal_roles
 * Owner chooses eligible scheduling roles. Owner is intentionally excluded.
 */
function saveJadwalRolesAction(session, payload) {
  if (session.user.role !== "owner") {
    return { ok: false, error: "Hanya Owner yang dapat mengatur role jadwal." };
  }

  var roles = payload && payload.roles;
  if (!Array.isArray(roles)) {
    return { ok: false, error: "Role jadwal tidak valid." };
  }

  var allowedRoles = roles.filter(function(role) {
    return role === "staff" || role === "admin";
  });
  if (!allowedRoles.length) {
    return { ok: false, error: "Pilih minimal satu role untuk jadwal." };
  }

  var ss = getTenantSpreadsheet(session);
  var settingsSheet = ss.getSheetByName("Pengaturan");
  if (!settingsSheet) {
    settingsSheet = ss.insertSheet("Pengaturan");
    settingsSheet.appendRow(["jadwal_roles"]);
  }

  var headers = settingsSheet.getRange(1, 1, 1, settingsSheet.getLastColumn()).getValues()[0];
  var roleColumn = headers.indexOf("jadwal_roles") + 1;
  if (!roleColumn) {
    roleColumn = settingsSheet.getLastColumn() + 1;
    settingsSheet.getRange(1, roleColumn).setValue("jadwal_roles");
  }
  if (settingsSheet.getLastRow() < 2) settingsSheet.getRange(2, 1).setValue("");
  settingsSheet.getRange(2, roleColumn).setValue(JSON.stringify(allowedRoles));

  return { ok: true, data: { allowed_roles: allowedRoles } };
}

/**
 * Action: save_jadwal_item
 */
function saveJadwalItemAction(session, payload) {
  var item = payload && payload.jadwal;
  if (!item || !item.hari || !item.shift_id || !item.user_id) {
    return { ok: false, error: "Data jadwal shift tidak lengkap." };
  }

  var ss = getTenantSpreadsheet(session);
  var jadwalSheet = ss.getSheetByName("JadwalMinggu");
  if (!jadwalSheet) {
    jadwalSheet = ss.insertSheet("JadwalMinggu");
  }

  // Rebuild only the header row by name. Existing data remains untouched.
  var jadwalHeaders = ["id", "hari", "tanggal", "shift_id", "shift_nama", "user_id", "user_name"];
  var jadwalLastCol = Math.max(jadwalSheet.getLastColumn(), jadwalHeaders.length);
  var existingHeaders = jadwalSheet.getLastRow() > 0
    ? jadwalSheet.getRange(1, 1, 1, jadwalLastCol).getValues()[0]
    : [];

  for (var h = 0; h < jadwalHeaders.length; h++) {
    if (existingHeaders.indexOf(jadwalHeaders[h]) === -1) {
      jadwalSheet.getRange(1, jadwalSheet.getLastColumn() + 1).setValue(jadwalHeaders[h]);
    }
  }

  var finalJadwalHeaders = jadwalSheet.getRange(1, 1, 1, jadwalSheet.getLastColumn()).getValues()[0];
  var tanggalColumn = finalJadwalHeaders.indexOf("tanggal") + 1;
  if (tanggalColumn) jadwalSheet.getRange(2, tanggalColumn, Math.max(jadwalSheet.getMaxRows() - 1, 1), 1).setNumberFormat("@");
  var jadwalRow = [];
  var jadwalValues = {
    id: item.id || "jdw-" + new Date().getTime(),
    hari: item.hari,
    tanggal: item.tanggal || "",
    shift_id: item.shift_id,
    shift_nama: item.shift_nama || "",
    user_id: item.user_id,
    user_name: item.user_name || ""
  };
  for (var c = 0; c < finalJadwalHeaders.length; c++) {
    jadwalRow.push(jadwalValues[finalJadwalHeaders[c]] || "");
  }
  jadwalSheet.appendRow(jadwalRow);

  item.id = jadwalValues.id;
  return { ok: true, data: { jadwal: item } };
}

/**
 * Action: delete_jadwal_item
 */
function deleteJadwalItemAction(session, payload) {
  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID jadwal tidak valid." };

  var ss = getTenantSpreadsheet(session);
  var sheet = ss.getSheetByName("JadwalMinggu");
  if (!sheet) return { ok: true, data: { id: id } };

  var data = sheet.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    if (data[r][0] === id) {
      sheet.deleteRow(r + 1);
      return { ok: true, data: { id: id } };
    }
  }
  return { ok: true, data: { id: id } };
}

/**
 * Action: save_tugas_masak
 */
function saveTugasMasakAction(session, payload) {
  var tugas = payload && payload.tugas;
  if (!tugas || !tugas.hari || !tugas.user_id || !tugas.catatan) {
    return { ok: false, error: "Data tugas masak tidak lengkap." };
  }

  var ss = getTenantSpreadsheet(session);
  var sheet = ss.getSheetByName("TugasMasak");
  if (!sheet) {
    sheet = ss.insertSheet("TugasMasak");
  }

  // Rebuild only the header row by name. Existing data remains untouched.
  var tugasHeaders = ["id", "hari", "tanggal", "user_id", "user_name", "catatan", "waktu_target"];
  var tugasLastCol = Math.max(sheet.getLastColumn(), tugasHeaders.length);
  var existingTugasHeaders = sheet.getLastRow() > 0
    ? sheet.getRange(1, 1, 1, tugasLastCol).getValues()[0]
    : [];

  for (var h = 0; h < tugasHeaders.length; h++) {
    if (existingTugasHeaders.indexOf(tugasHeaders[h]) === -1) {
      sheet.getRange(1, sheet.getLastColumn() + 1).setValue(tugasHeaders[h]);
    }
  }

  var finalTugasHeaders = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var tugasTanggalColumn = finalTugasHeaders.indexOf("tanggal") + 1;
  if (tugasTanggalColumn) sheet.getRange(2, tugasTanggalColumn, Math.max(sheet.getMaxRows() - 1, 1), 1).setNumberFormat("@");
  var tugasRow = [];
  var tugasValues = {
    id: tugas.id || "tm-" + new Date().getTime(),
    hari: tugas.hari,
    tanggal: tugas.tanggal || "",
    user_id: tugas.user_id,
    user_name: tugas.user_name || "",
    catatan: tugas.catatan,
    waktu_target: tugas.waktu_target || "Sebelum operasional"
  };
  for (var c = 0; c < finalTugasHeaders.length; c++) {
    tugasRow.push(tugasValues[finalTugasHeaders[c]] || "");
  }
  sheet.appendRow(tugasRow);

  tugas.id = tugasValues.id;
  return { ok: true, data: { tugas: tugas } };
}

/**
 * Action: delete_tugas_masak
 */
function deleteTugasMasakAction(session, payload) {
  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID tugas tidak valid." };

  var ss = getTenantSpreadsheet(session);
  var sheet = ss.getSheetByName("TugasMasak");
  if (!sheet) return { ok: true, data: { id: id } };

  var data = sheet.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    if (data[r][0] === id) {
      sheet.deleteRow(r + 1);
      return { ok: true, data: { id: id } };
    }
  }
  return { ok: true, data: { id: id } };
}

/**
 * Action: get_checklist_data
 */
function getChecklistDataAction(session, payload) {
  var tanggal = (payload && payload.tanggal) || new Date().toISOString().split("T")[0];
  var ss = getTenantSpreadsheet(session);

  var catSheet = ss.getSheetByName("ChecklistKategori");
  var taskSheet = ss.getSheetByName("ChecklistTugas");
  var logSheet = ss.getSheetByName("ChecklistLog") || ss.getSheetByName("ChecklistLogs");

  var categories = (catSheet && catSheet.getLastRow() > 1) ? getSheetDataAsObjects(catSheet) : [
    { id: "chk-cat-1", nama: "Opening (Buka Kafe)" },
    { id: "chk-cat-2", nama: "Closing (Tutup Kafe)" },
    { id: "chk-cat-3", nama: "Sanitasi & Kebersihan Bar" }
  ];

  var tasks = (taskSheet && taskSheet.getLastRow() > 1) ? getSheetDataAsObjects(taskSheet) : [
    { id: "chk-t-1", kategori_id: "chk-cat-1", judul: "Cek kebersihan mesin espresso & cuci portafilter" },
    { id: "chk-t-2", kategori_id: "chk-cat-1", judul: "Kalibrasi grinder (dial-in rasio 1:2 dalam 27-30 detik)" },
    { id: "chk-t-3", kategori_id: "chk-cat-1", judul: "Cek suhu chiller susu & kulkas bahan baku (< 4°C)" },
    { id: "chk-t-4", kategori_id: "chk-cat-1", judul: "Siapkan laci kasir & modal kembalian uang pecahan kecil" },
    { id: "chk-t-5", kategori_id: "chk-cat-1", judul: "Chemical backflush mesin espresso dengan bubuk cafiza" },
    { id: "chk-t-6", kategori_id: "chk-cat-2", judul: "Rendam & bersihkan steam wand hingga bebas kerak susu" },
    { id: "chk-t-7", kategori_id: "chk-cat-2", judul: "Kosongkan knockbox ampas kopi & buang sampah ke luar" }
  ];

  var allLogs = (logSheet && logSheet.getLastRow() > 1) ? getSheetDataAsObjects(logSheet) : [];
  var dayLogs = allLogs.filter(function(l) {
    return l.tanggal === tanggal;
  }).map(function(l) {
    l.selesai = l.selesai === true || l.selesai === "true";
    return l;
  });

  return {
    ok: true,
    data: {
      categories: categories,
      tasks: tasks,
      logs: dayLogs,
      tanggal: tanggal
    }
  };
}

/**
 * Action: toggle_checklist_task
 */
function checklistTodayKey() {
  return Utilities.formatDate(new Date(), "Asia/Jakarta", "yyyy-MM-dd");
}

function toggleChecklistTaskAction(session, payload) {
  var taskId = payload && payload.tugas_id;
  var tanggal = (payload && payload.tanggal) || checklistTodayKey();
  if (!taskId) return { ok: false, error: "ID tugas tidak valid." };
  if (tanggal !== checklistTodayKey()) return { ok: false, error: "Checklist hanya dapat diubah pada hari ini." };

  var ss = getTenantSpreadsheet(session);
  var logSheet = ss.getSheetByName("ChecklistLog") || ss.getSheetByName("ChecklistLogs");
  if (!logSheet) {
    logSheet = ss.insertSheet("ChecklistLog");
    logSheet.appendRow(["id", "tugas_id", "tanggal", "selesai", "petugas_nama", "waktu_selesai"]);
  }

  var data = logSheet.getDataRange().getValues();
  var waktu = Utilities.formatDate(new Date(), "Asia/Jakarta", "HH:mm");
  var petugas = session.user.name || "Staff";

  for (var r = 1; r < data.length; r++) {
    if (data[r][1] === taskId && data[r][2] === tanggal) {
      var currentVal = data[r][3] === true || data[r][3] === "true";
      var newVal = !currentVal;
      logSheet.getRange(r + 1, 4, 1, 3).setValues([[newVal, petugas, waktu]]);
      return {
        ok: true,
        data: { log: { id: data[r][0], tugas_id: taskId, tanggal: tanggal, selesai: newVal, petugas_nama: petugas, waktu_selesai: waktu } }
      };
    }
  }

  // Insert new log
  var logId = "chk-log-" + new Date().getTime();
  logSheet.appendRow([logId, taskId, tanggal, true, petugas, waktu]);
  return {
    ok: true,
    data: { log: { id: logId, tugas_id: taskId, tanggal: tanggal, selesai: true, petugas_nama: petugas, waktu_selesai: waktu } }
  };
}

/**
 * Action: save_shift
 */
function resetChecklistTodayAction(session, payload) {
  if (session.user.role !== "owner" && session.user.role !== "admin") return { ok: false, error: "Akses ditolak." };
  var tanggal = (payload && payload.tanggal) || checklistTodayKey();
  if (tanggal !== checklistTodayKey()) return { ok: false, error: "Hanya checklist hari ini yang dapat direset." };
  var ss = getTenantSpreadsheet(session);
  var logSheet = ss.getSheetByName("ChecklistLog") || ss.getSheetByName("ChecklistLogs");
  if (!logSheet || logSheet.getLastRow() <= 1) return { ok: true, data: { tanggal: tanggal } };
  var data = logSheet.getDataRange().getValues();
  var kept = [data[0]];
  for (var r = 1; r < data.length; r++) if (String(data[r][2]) !== tanggal) kept.push(data[r]);
  logSheet.clearContents();
  logSheet.getRange(1, 1, kept.length, kept[0].length).setValues(kept);
  return { ok: true, data: { tanggal: tanggal } };
}

function saveShiftAction(session, payload) {
  var shift = payload && payload.shift;
  if (!shift || !shift.nama || !shift.jam_mulai || !shift.jam_selesai) {
    return { ok: false, error: "Nama shift dan jam operasional wajib diisi." };
  }

  var ss = getTenantSpreadsheet(session);
  var sheet = ss.getSheetByName("Shift") || ss.getSheetByName("Shifts");
  if (!sheet) {
    sheet = ss.insertSheet("Shift");
    sheet.appendRow(["id", "nama", "jam_mulai", "jam_selesai"]);
  }

  var id = shift.id || "sh-" + new Date().getTime();
  sheet.appendRow([id, shift.nama, shift.jam_mulai, shift.jam_selesai]);
  shift.id = id;
  return { ok: true, data: { shift: shift } };
}

/**
 * Action: delete_shift
 */
function deleteShiftAction(session, payload) {
  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID shift tidak valid." };

  var ss = getTenantSpreadsheet(session);
  var jadwalSheet = ss.getSheetByName("JadwalMinggu");
  var jadwalData = jadwalSheet ? jadwalSheet.getDataRange().getValues() : [];
  for (var j = 1; j < jadwalData.length; j++) if (jadwalData[j][3] === id) {
    return { ok: false, error: "Shift masih digunakan pada jadwal. Hapus atau ubah jadwal terkait dahulu." };
  }
  var sheet = ss.getSheetByName("Shift") || ss.getSheetByName("Shifts");
  if (!sheet) return { ok: true, data: { id: id } };

  var data = sheet.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    if (data[r][0] === id) {
      sheet.deleteRow(r + 1);
      return { ok: true, data: { id: id } };
    }
  }
  return { ok: true, data: { id: id } };
}

/**
 * Action: save_checklist_kategori
 */
function deleteChecklistKategoriAction(session, payload) {
  if (session.user.role === "staff") return { ok: false, error: "Akses ditolak." };
  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID kategori tidak valid." };
  var ss = getTenantSpreadsheet(session);
  var taskSheet = ss.getSheetByName("ChecklistTugas");
  var taskData = taskSheet ? taskSheet.getDataRange().getValues() : [];
  var used = 0;
  for (var t = 1; t < taskData.length; t++) if (taskData[t][1] === id) used++;
  if (used) return { ok: false, error: "Kategori masih memiliki " + used + " butir tugas. Hapus atau pindahkan tugas dahulu." };
  var sheet = ss.getSheetByName("ChecklistKategori");
  if (!sheet) return { ok: true, data: { id: id } };
  var rows = sheet.getDataRange().getValues();
  for (var r = 1; r < rows.length; r++) if (rows[r][0] === id) {
    sheet.deleteRow(r + 1);
    return { ok: true, data: { id: id } };
  }
  return { ok: false, error: "Kategori tidak ditemukan." };
}

function saveChecklistKategoriAction(session, payload) {
  var nama = payload && payload.nama ? payload.nama.toString().trim() : "";
  if (!nama) {
    return { ok: false, error: "Nama kategori checklist wajib diisi." };
  }

  var ss = getTenantSpreadsheet(session);
  var sheet = ss.getSheetByName("ChecklistKategori");
  if (!sheet) {
    sheet = ss.insertSheet("ChecklistKategori");
    sheet.appendRow(["id", "nama"]);
  }

  var id = "chk-cat-" + new Date().getTime();
  sheet.appendRow([id, nama]);
  return { ok: true, data: { category: { id: id, nama: nama } } };
}

/**
 * Action: save_checklist_task
 */
function saveChecklistTaskAction(session, payload) {
  var task = payload && payload.task;
  if (!task || !task.judul || !task.kategori_id) {
    return { ok: false, error: "Judul tugas dan kategori wajib diisi." };
  }

  var ss = getTenantSpreadsheet(session);
  var sheet = ss.getSheetByName("ChecklistTugas");
  if (!sheet) {
    sheet = ss.insertSheet("ChecklistTugas");
    sheet.appendRow(["id", "kategori_id", "judul"]);
  }

  var id = task.id || "chk-t-" + new Date().getTime();
  sheet.appendRow([id, task.kategori_id, task.judul]);
  task.id = id;
  return { ok: true, data: { task: task } };
}

/**
 * Action: delete_checklist_task
 */
function deleteChecklistTaskAction(session, payload) {
  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID tugas tidak valid." };

  var ss = getTenantSpreadsheet(session);
  var sheet = ss.getSheetByName("ChecklistTugas");
  if (!sheet) return { ok: true, data: { id: id } };

  var data = sheet.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    if (data[r][0] === id) {
      sheet.deleteRow(r + 1);
      return { ok: true, data: { id: id } };
    }
  }
  return { ok: true, data: { id: id } };
}
