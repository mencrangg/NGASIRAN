/**
 * NGASIRAN POS - Google Apps Script Backend (Menu.gs)
 * Menu and Category Operations with Role Enforcement
 */

function getMenuAction(session) {
  var cacheKey = tenantCacheKey("menu", session);
  var cached = getCachedJson(cacheKey);
  if (cached) return { ok: true, data: cached };

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var katSheet = ss.getSheetByName("KategoriMenu");
  var menuSheet = ss.getSheetByName("Menu");

  var katData = katSheet.getDataRange().getValues();
  var menuData = menuSheet.getDataRange().getValues();

  var categories = [];
  var katMap = {};
  for (var k = 1; k < katData.length; k++) {
    var c = {
      id: katData[k][0],
      nama: katData[k][1],
      urutan: Number(katData[k][2]) || k
    };
    categories.push(c);
    katMap[c.id] = c.nama;
  }

  var menu = [];
  for (var m = 1; m < menuData.length; m++) {
    var catId = menuData[m][1];
    menu.push({
      id: menuData[m][0],
      kategori_id: catId,
      kategori_nama: katMap[catId] || "",
      nama: menuData[m][2],
      harga: Number(menuData[m][3]) || 0,
      deskripsi: menuData[m][4] || "",
      gambar: menuData[m][5] || "☕",
      tersedia: Boolean(menuData[m][6]),
      stok: Number(menuData[m][7]) || 0
    });
  }

  categories.sort(function(a, b) { return String(a.nama).localeCompare(String(b.nama), 'id'); });
  menu.sort(function(a, b) { return String(a.nama).localeCompare(String(b.nama), 'id'); });
  var data = { categories: categories, menu: menu };
  putCachedJson(cacheKey, data, 120);
  return { ok: true, data: data };
}

function saveMenuItemAction(session, payload) {
  // Only Owner and Admin can manage menu items
  if (session.role === "staff") {
    return { ok: false, error: "Akses ditolak: Hanya Owner dan Admin yang dapat mengubah menu." };
  }

  var item = payload.item;
  if (!item || !item.nama || !item.harga) {
    return { ok: false, error: "Nama dan harga menu wajib diisi." };
  }

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var menuSheet = ss.getSheetByName("Menu");
  var menuData = menuSheet.getDataRange().getValues();

  var targetRow = -1;
  if (item.id) {
    for (var i = 1; i < menuData.length; i++) {
      if (menuData[i][0] === item.id) {
        targetRow = i + 1;
        break;
      }
    }
  }

  var id = item.id || "menu-" + Utilities.getUuid().substring(0, 8);
  var rowValues = [
    id,
    item.kategori_id,
    item.nama,
    item.harga,
    item.deskripsi || "",
    item.gambar || "☕",
    item.tersedia !== false,
    typeof item.stok === "number" ? item.stok : 20
  ];

  if (targetRow > 0) {
    menuSheet.getRange(targetRow, 1, 1, 8).setValues([rowValues]);
  } else {
    menuSheet.appendRow(rowValues);
  }

  item.id = id;
  clearCached(tenantCacheKey("menu", session));
  return { ok: true, data: { item: item } };
}

function deleteMenuItemAction(session, payload) {
  if (session.role === "staff") {
    return { ok: false, error: "Akses ditolak: Hanya Owner dan Admin yang dapat menghapus menu." };
  }

  var id = payload.id;
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var menuSheet = ss.getSheetByName("Menu");
  var menuData = menuSheet.getDataRange().getValues();

  for (var i = 1; i < menuData.length; i++) {
    if (menuData[i][0] === id) {
      menuSheet.deleteRow(i + 1);
      clearCached(tenantCacheKey("menu", session));
      return { ok: true, data: { id: id } };
    }
  }

  return { ok: false, error: "Menu tidak ditemukan" };
}

function deleteKategoriMenuAction(session, payload) {
  if (session.role === "staff") return { ok: false, error: "Akses ditolak." };
  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID kategori tidak valid." };
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var menuSheet = ss.getSheetByName("Menu");
  var menuData = menuSheet ? menuSheet.getDataRange().getValues() : [];
  var used = 0;
  for (var m = 1; m < menuData.length; m++) if (menuData[m][1] === id) used++;
  if (used) return { ok: false, error: "Kategori masih dipakai oleh " + used + " menu. Pindahkan atau hapus menu tersebut dahulu." };
  var sheet = ss.getSheetByName("KategoriMenu");
  if (!sheet) return { ok: true, data: { id: id } };
  var rows = sheet.getDataRange().getValues();
  for (var r = 1; r < rows.length; r++) if (rows[r][0] === id) {
    sheet.deleteRow(r + 1);
    clearCached(tenantCacheKey("menu", session));
    return { ok: true, data: { id: id } };
  }
  return { ok: false, error: "Kategori tidak ditemukan." };
}

function saveKategoriMenuAction(session, payload) {
  if (session.role === "staff") {
    return { ok: false, error: "Akses ditolak: Hanya Owner dan Admin yang dapat menambah kategori." };
  }

  var nama = payload && payload.nama ? payload.nama.toString().trim() : "";
  if (!nama) {
    return { ok: false, error: "Nama kategori menu wajib diisi." };
  }

  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var katSheet = ss.getSheetByName("KategoriMenu");
  if (!katSheet) {
    katSheet = ss.insertSheet("KategoriMenu");
    katSheet.appendRow(["id", "nama", "urutan"]);
  }

  var id = "cat-" + Utilities.getUuid().substring(0, 8);
  var urutan = katSheet.getLastRow();
  katSheet.appendRow([id, nama, urutan]);
  clearCached(tenantCacheKey("menu", session));

  return { ok: true, data: { category: { id: id, nama: nama, urutan: urutan } } };
}
