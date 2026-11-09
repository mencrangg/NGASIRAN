/**
 * NGASIRAN POS - Google Apps Script Backend (StaffAndOps.gs)
 * Phase 4: Kelola Staff, Jadwal Shift Mingguan, Tugas Masak & Checklist Operasional
 */

/**
 * Action: get_staff_list
 * Returns all registered staff users for this tenant from master database
 */
function getStaffListAction(session) {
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
      id: u.id,
      tenant_id: u.tenant_id,
      name: u.name,
      email: u.email,
      role: u.role,
      is_active: u.is_active === true || u.is_active === "true",
      created_at: u.created_at
    };
  });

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

  var id = staff.id || "user-" + new Date().getTime();
  var email = staff.email.trim().toLowerCase();
  var name = staff.name.trim();
  var role = staff.role || "staff";
  var isActive = staff.is_active !== undefined ? staff.is_active : true;
  var createdAt = staff.created_at || new Date().toISOString();

  if (staff.id) {
    for (var r = 1; r < data.length; r++) {
      if (data[r][0] === staff.id) {
        if (data[r][4] === "owner" && session.user.role !== "owner") {
          return { ok: false, error: "Tidak dapat mengubah data Owner." };
        }
        // Update row
        usersSheet.getRange(r + 1, 3, 1, 4).setValues([[
          name, email, role, isActive
        ]]);
        return {
          ok: true,
          data: { user: { id: id, tenant_id: session.tenant.id, name: name, email: email, role: role, is_active: isActive, created_at: createdAt } }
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

  // Append new user: [id, tenant_id, name, email, role, is_active, password_hash, created_at]
  usersSheet.appendRow([id, session.tenant.id, name, email, role, isActive, "", createdAt]);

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
      if (data[r][4] === "owner") {
        return { ok: false, error: "Akun Owner tidak dapat dinonaktifkan." };
      }
      var currentStatus = data[r][5] === true || data[r][5] === "true";
      var newStatus = !currentStatus;
      usersSheet.getRange(r + 1, 6).setValue(newStatus);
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
      if (data[r][4] === "owner") return { ok: false, error: "Tidak dapat menghapus Owner." };
      usersSheet.deleteRow(r + 1);
      return { ok: true, data: { id: id } };
    }
  }

  return { ok: true, data: { id: id } };
}

/**
 * Action: get_jadwal_data
 */
function getJadwalDataAction(session) {
  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);
  var shiftSheet = ss.getSheetByName("Shifts");
  var jadwalSheet = ss.getSheetByName("JadwalMinggu");
  var tugasSheet = ss.getSheetByName("TugasMasak");

  var shifts = (shiftSheet && shiftSheet.getLastRow() > 1) ? getSheetDataAsObjects(shiftSheet) : [
    { id: "sh-1", nama: "Shift Pagi (Opening)", jam_mulai: "07:00", jam_selesai: "15:00" },
    { id: "sh-2", nama: "Shift Middle (Rush Hour)", jam_mulai: "11:00", jam_selesai: "19:00" },
    { id: "sh-3", nama: "Shift Sore / Malam (Closing)", jam_mulai: "15:00", jam_selesai: "23:00" }
  ];

  var jadwal = (jadwalSheet && jadwalSheet.getLastRow() > 1) ? getSheetDataAsObjects(jadwalSheet) : [];
  var tugasMasak = (tugasSheet && tugasSheet.getLastRow() > 1) ? getSheetDataAsObjects(tugasSheet) : [];

  var staff = getStaffListAction(session).data.users.filter(function(u) { return u.is_active; });

  return {
    ok: true,
    data: {
      shifts: shifts,
      jadwal: jadwal,
      tugas_masak: tugasMasak,
      staff: staff
    }
  };
}

/**
 * Action: save_jadwal_item
 */
function saveJadwalItemAction(session, payload) {
  var item = payload && payload.jadwal;
  if (!item || !item.hari || !item.shift_id || !item.user_id) {
    return { ok: false, error: "Data jadwal shift tidak lengkap." };
  }

  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);
  var jadwalSheet = ss.getSheetByName("JadwalMinggu");
  if (!jadwalSheet) {
    jadwalSheet = ss.insertSheet("JadwalMinggu");
    jadwalSheet.appendRow(["id", "hari", "shift_id", "shift_nama", "user_id", "user_name"]);
  }

  var id = item.id || "jdw-" + new Date().getTime();
  jadwalSheet.appendRow([id, item.hari, item.shift_id, item.shift_nama || "", item.user_id, item.user_name || ""]);

  return { ok: true, data: { jadwal: item } };
}

/**
 * Action: delete_jadwal_item
 */
function deleteJadwalItemAction(session, payload) {
  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID jadwal tidak valid." };

  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);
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

  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);
  var sheet = ss.getSheetByName("TugasMasak");
  if (!sheet) {
    sheet = ss.insertSheet("TugasMasak");
    sheet.appendRow(["id", "hari", "user_id", "user_name", "catatan", "waktu_target"]);
  }

  var id = tugas.id || "tm-" + new Date().getTime();
  sheet.appendRow([id, tugas.hari, tugas.user_id, tugas.user_name || "", tugas.catatan, tugas.waktu_target || "08:00"]);

  return { ok: true, data: { tugas: tugas } };
}

/**
 * Action: delete_tugas_masak
 */
function deleteTugasMasakAction(session, payload) {
  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID tugas tidak valid." };

  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);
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
  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);

  var catSheet = ss.getSheetByName("ChecklistKategori");
  var taskSheet = ss.getSheetByName("ChecklistTugas");
  var logSheet = ss.getSheetByName("ChecklistLogs");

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
function toggleChecklistTaskAction(session, payload) {
  var taskId = payload && payload.tugas_id;
  var tanggal = (payload && payload.tanggal) || new Date().toISOString().split("T")[0];
  if (!taskId) return { ok: false, error: "ID tugas tidak valid." };

  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);
  var logSheet = ss.getSheetByName("ChecklistLogs");
  if (!logSheet) {
    logSheet = ss.insertSheet("ChecklistLogs");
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
