/**
 * NGASIRAN POS - Google Apps Script Backend (Orders.gs)
 * Order Lifecycle, Payment Processing, Ingredient Stock Deduction & Restoration (Phase 1 & 2)
 */

function getOrdersAction(session, payload) {
  payload = payload || {};
  var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
  var ordersSheet = ss.getSheetByName("Orders");
  var ordersData = ordersSheet.getDataRange().getValues();
  var limit = Math.max(1, Math.min(Number(payload.limit) || 50, 200));
  var status = payload.status || "";
  var before = payload.before ? new Date(payload.before).getTime() : 0;
  var from = payload.from ? new Date(payload.from).getTime() : 0;
  var to = payload.to ? new Date(payload.to).getTime() : 0;
  var beforeId = payload.before_id || "";
  var reachedCursor = !beforeId;
  var selected = [];

  // Sheets append orders chronologically; scan backward to avoid joining history unnecessarily.
  for (var o = ordersData.length - 1; o >= 1 && selected.length < limit; o--) {
    var waktu = ordersData[o][10];
    var waktuMs = new Date(waktu).getTime();
    var isActive = ordersData[o][5] === "belum_dibayar";
    if (!reachedCursor) { if (ordersData[o][0] === beforeId) reachedCursor = true; continue; }
    if (before && waktuMs >= before) continue;
    if (from && waktuMs < from) continue;
    if (to && waktuMs >= to) continue;
    if (status === "aktif" && !isActive) continue;
    if (status === "riwayat" && isActive) continue;
    selected.unshift(ordersData[o]);
  }

  var orderIds = {};
  for (var i = 0; i < selected.length; i++) orderIds[selected[i][0]] = true;
  var itemsData = ss.getSheetByName("OrderItems").getDataRange().getValues();
  var payData = ss.getSheetByName("Pembayaran").getDataRange().getValues();
  var voidData = ss.getSheetByName("VoidRefundLog").getDataRange().getValues();
  var itemsByOrder = {}, payByOrder = {}, voidByOrder = {};

  for (var x = 1; x < itemsData.length; x++) if (orderIds[itemsData[x][1]]) {
    var itemOrderId = itemsData[x][1];
    if (!itemsByOrder[itemOrderId]) itemsByOrder[itemOrderId] = [];
    itemsByOrder[itemOrderId].push({ id: itemsData[x][0], order_id: itemOrderId, menu_id: itemsData[x][2], menu_nama: itemsData[x][3], harga: itemsData[x][4], qty: itemsData[x][5], subtotal: itemsData[x][6], catatan: itemsData[x][7] });
  }
  for (var p = 1; p < payData.length; p++) if (orderIds[payData[p][1]]) payByOrder[payData[p][1]] = { id: payData[p][0], order_id: payData[p][1], metode: payData[p][2], subtotal: payData[p][3], pajak_persen: payData[p][4], pajak_nominal: payData[p][5], diskon_nominal: payData[p][6], total_bayar: payData[p][7], uang_diterima: payData[p][8], kembalian: payData[p][9], waktu_bayar: payData[p][10], kasir_nama: payData[p][11] };
  for (var v = 1; v < voidData.length; v++) if (orderIds[voidData[v][1]]) voidByOrder[voidData[v][1]] = { id: voidData[v][0], order_id: voidData[v][1], tipe: voidData[v][2], alasan: voidData[v][3], nominal: voidData[v][4], petugas_nama: voidData[v][5], waktu: voidData[v][6] };

  var orders = [];
  for (var j = selected.length - 1; j >= 0; j--) {
    var row = selected[j], id = row[0];
    orders.push({ id: id, nomor_struk: row[1], tipe: row[2], nomor_meja: row[3], nama_pelanggan: row[4], status: row[5], subtotal: row[6], pajak_nominal: row[7], diskon_nominal: row[8], total: row[9], waktu_pesan: row[10], kasir_nama: row[11], sumber: row[12], items: itemsByOrder[id] || [], pembayaran: payByOrder[id] || null, void_refund: voidByOrder[id] || null });
  }
  return { ok: true, data: { orders: orders, next_before: orders.length === limit ? orders[orders.length - 1].waktu_pesan : "", next_id: orders.length === limit ? orders[orders.length - 1].id : "", date_filter_applied: !!(payload.from && payload.to) } };
}

function createOrderAction(session, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var order = payload.order;
    if (!order || !order.items || order.items.length === 0) {
      return { ok: false, error: "Pesanan kosong" };
    }

    var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
    var ordersSheet = ss.getSheetByName("Orders");
    var itemsSheet = ss.getSheetByName("OrderItems");
    var menuSheet = ss.getSheetByName("Menu");
    var bahanSheet = ss.getSheetByName("Bahan");
    var compSheet = ss.getSheetByName("Komposisi");
    var logSheet = ss.getSheetByName("StokLog");

    var orderId = order.id || "ord-" + Utilities.getUuid().substring(0, 8);
    var waktuPesan = order.waktu_pesan || new Date().toISOString();

    // Append to Orders Sheet
    ordersSheet.appendRow([
      orderId,
      order.nomor_struk,
      order.tipe,
      order.nomor_meja || "",
      order.nama_pelanggan || "",
      order.status || "belum_dibayar",
      order.subtotal,
      order.pajak_nominal || 0,
      order.diskon_nominal || 0,
      order.total,
      waktuPesan,
      session.user ? session.user.name : (order.kasir_nama || "Kasir"),
      order.sumber || "kasir"
    ]);

    // Read compositions
    var compData = compSheet.getDataRange().getValues();
    var compsByMenu = {};
    for (var c = 1; c < compData.length; c++) {
      var mId = compData[c][1];
      if (!compsByMenu[mId]) compsByMenu[mId] = [];
      compsByMenu[mId].push({
        bahan_id: compData[c][2],
        jumlah: Number(compData[c][3]) || 0
      });
    }

    // Append items & compute ingredient stock deductions
    var ingredientDeductions = {};
    var menuDeductions = {};

    for (var i = 0; i < order.items.length; i++) {
      var item = order.items[i];
      var itemId = item.id || "item-" + Utilities.getUuid().substring(0, 8);

      itemsSheet.appendRow([
        itemId,
        orderId,
        item.menu_id,
        item.menu_nama,
        item.harga,
        item.qty,
        item.subtotal,
        item.catatan || ""
      ]);

      menuDeductions[item.menu_id] = (menuDeductions[item.menu_id] || 0) + item.qty;

      // Ingredient deduction via composition
      var recipe = compsByMenu[item.menu_id];
      if (recipe && recipe.length > 0) {
        for (var r = 0; r < recipe.length; r++) {
          var ing = recipe[r];
          var totalUsed = ing.jumlah * item.qty;
          ingredientDeductions[ing.bahan_id] = (ingredientDeductions[ing.bahan_id] || 0) + totalUsed;
        }
      }
    }

    // Decrement stock in Bahan sheet & log
    var bahanData = bahanSheet.getDataRange().getValues();
    for (var b = 1; b < bahanData.length; b++) {
      var bId = bahanData[b][0];
      if (ingredientDeductions[bId]) {
        var curBahanStok = Number(bahanData[b][4]) || 0;
        var newBahanStok = curBahanStok - ingredientDeductions[bId];
        bahanSheet.getRange(b + 1, 5).setValue(newBahanStok);

        logSheet.appendRow([
          "log-" + Utilities.getUuid().substring(0, 8),
          bId,
          -ingredientDeductions[bId],
          newBahanStok,
          "keluar_order",
          "Pesanan #" + order.nomor_struk,
          new Date().toISOString(),
          session.user ? session.user.name : "Kasir"
        ]);
      }
    }

    // Decrement stock in Menu sheet for fallback
    var menuData = menuSheet.getDataRange().getValues();
    for (var m = 1; m < menuData.length; m++) {
      var menuId = menuData[m][0];
      if (menuDeductions[menuId]) {
        var currentStock = Number(menuData[m][7]) || 0;
        menuSheet.getRange(m + 1, 8).setValue(currentStock - menuDeductions[menuId]);
      }
    }

    // If order was paid directly ("Simpan & Bayar")
    if (order.status === "selesai" && order.pembayaran) {
      var paySheet = ss.getSheetByName("Pembayaran");
      var p = order.pembayaran;
      paySheet.appendRow([
        p.id || "pay-" + Utilities.getUuid().substring(0, 8),
        orderId,
        p.metode,
        p.subtotal,
        p.pajak_persen,
        p.pajak_nominal,
        p.diskon_nominal,
        p.total_bayar,
        p.uang_diterima,
        p.kembalian,
        p.waktu_bayar || new Date().toISOString(),
        session.user ? session.user.name : "Kasir"
      ]);
    }

    clearCached(tenantCacheKey("menu", session));
    clearCached(tenantCacheKey("stok-master", session));
    return {
      ok: true,
      data: {
        order: {
          id: orderId,
          nomor_struk: order.nomor_struk,
          tipe: order.tipe,
          nomor_meja: order.nomor_meja,
          nama_pelanggan: order.nama_pelanggan,
          status: order.status,
          subtotal: order.subtotal,
          pajak_nominal: order.pajak_nominal,
          diskon_nominal: order.diskon_nominal,
          total: order.total,
          waktu_pesan: waktuPesan,
          kasir_nama: session.user ? session.user.name : "Kasir",
          items: order.items,
          pembayaran: order.pembayaran
        }
      }
    };
  } finally {
    lock.releaseLock();
  }
}

function updateOrderAction(session, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var order = payload && payload.order;
    if (!order || !order.id || !Array.isArray(order.items) || !order.items.length) return { ok: false, error: "Data pesanan tidak valid." };
    var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
    var ordersSheet = ss.getSheetByName("Orders");
    var itemsSheet = ss.getSheetByName("OrderItems");
    var menuSheet = ss.getSheetByName("Menu");
    var bahanSheet = ss.getSheetByName("Bahan");
    var compSheet = ss.getSheetByName("Komposisi");
    var logSheet = ss.getSheetByName("StokLog");
    var ordersData = ordersSheet.getDataRange().getValues();
    var orderRow = -1, previousOrder = null;
    for (var o = 1; o < ordersData.length; o++) if (ordersData[o][0] === order.id) { orderRow = o + 1; previousOrder = ordersData[o]; break; }
    if (orderRow === -1) return { ok: false, error: "Pesanan tidak ditemukan." };
    if (previousOrder[5] !== "belum_dibayar") return { ok: false, error: "Hanya pesanan belum dibayar yang dapat diubah." };

    var oldItemsData = itemsSheet.getDataRange().getValues();
    var oldMenuQty = {}, newMenuQty = {};
    for (var i = 1; i < oldItemsData.length; i++) if (oldItemsData[i][1] === order.id) oldMenuQty[oldItemsData[i][2]] = (oldMenuQty[oldItemsData[i][2]] || 0) + Number(oldItemsData[i][5] || 0);
    for (var n = 0; n < order.items.length; n++) newMenuQty[order.items[n].menu_id] = (newMenuQty[order.items[n].menu_id] || 0) + Number(order.items[n].qty || 0);

    var compData = compSheet.getDataRange().getValues(), compsByMenu = {};
    for (var c = 1; c < compData.length; c++) { var menuId = compData[c][1]; if (!compsByMenu[menuId]) compsByMenu[menuId] = []; compsByMenu[menuId].push({ bahan_id: compData[c][2], jumlah: Number(compData[c][3]) || 0 }); }
    var allMenuIds = {};
    for (var oldId in oldMenuQty) allMenuIds[oldId] = true;
    for (var newId in newMenuQty) allMenuIds[newId] = true;
    var bahanDelta = {}, menuDelta = {};
    for (var id in allMenuIds) {
      var delta = (newMenuQty[id] || 0) - (oldMenuQty[id] || 0);
      if (!delta) continue;
      menuDelta[id] = delta;
      var recipe = compsByMenu[id] || [];
      for (var r = 0; r < recipe.length; r++) bahanDelta[recipe[r].bahan_id] = (bahanDelta[recipe[r].bahan_id] || 0) - (recipe[r].jumlah * delta);
    }

    var bahanData = bahanSheet.getDataRange().getValues();
    for (var b = 1; b < bahanData.length; b++) if (bahanDelta[bahanData[b][0]]) {
      var stockAfter = (Number(bahanData[b][4]) || 0) + bahanDelta[bahanData[b][0]];
      bahanSheet.getRange(b + 1, 5).setValue(stockAfter);
      logSheet.appendRow(["log-" + Utilities.getUuid().substring(0, 8), bahanData[b][0], bahanDelta[bahanData[b][0]], stockAfter, "keluar_order", "Perubahan pesanan #" + previousOrder[1], new Date().toISOString(), session.user ? session.user.name : "Kasir"]);
    }
    var menuData = menuSheet.getDataRange().getValues();
    for (var m = 1; m < menuData.length; m++) if (menuDelta[menuData[m][0]]) menuSheet.getRange(m + 1, 8).setValue((Number(menuData[m][7]) || 0) - menuDelta[menuData[m][0]]);

    for (var d = oldItemsData.length - 1; d >= 1; d--) if (oldItemsData[d][1] === order.id) itemsSheet.deleteRow(d + 1);
    for (var a = 0; a < order.items.length; a++) { var item = order.items[a]; itemsSheet.appendRow([item.id || "item-" + Utilities.getUuid().substring(0, 8), order.id, item.menu_id, item.menu_nama, item.harga, item.qty, item.subtotal, item.catatan || ""]); }
    ordersSheet.getRange(orderRow, 3, 1, 8).setValues([[order.tipe, order.nomor_meja || "", order.nama_pelanggan || "", "belum_dibayar", order.subtotal, order.pajak_nominal || 0, order.diskon_nominal || 0, order.total]]);
    clearCached(tenantCacheKey("menu", session));
    clearCached(tenantCacheKey("stok-master", session));
    return { ok: true, data: { order: { id: order.id, nomor_struk: previousOrder[1], tipe: order.tipe, nomor_meja: order.nomor_meja || "", nama_pelanggan: order.nama_pelanggan || "", status: "belum_dibayar", items: order.items, subtotal: order.subtotal, pajak_nominal: order.pajak_nominal || 0, diskon_nominal: order.diskon_nominal || 0, total: order.total, waktu_pesan: previousOrder[10], kasir_nama: previousOrder[11], sumber: previousOrder[12] } } };
  } finally { lock.releaseLock(); }
}

function payOrderAction(session, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var orderId = payload.order_id;
    var pembayaran = payload.pembayaran;

    var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
    var ordersSheet = ss.getSheetByName("Orders");
    var paySheet = ss.getSheetByName("Pembayaran");

    var ordersData = ordersSheet.getDataRange().getValues();
    var rowIndex = -1;
    var matchedRow = null;
    for (var i = 1; i < ordersData.length; i++) {
      if (ordersData[i][0] === orderId) {
        rowIndex = i + 1;
        matchedRow = ordersData[i];
        break;
      }
    }

    if (rowIndex === -1) {
      return { ok: false, error: "Pesanan tidak ditemukan" };
    }

    // Update status to 'selesai'
    ordersSheet.getRange(rowIndex, 6).setValue("selesai");
    if (pembayaran.pajak_nominal !== undefined) ordersSheet.getRange(rowIndex, 8).setValue(pembayaran.pajak_nominal);
    if (pembayaran.diskon_nominal !== undefined) ordersSheet.getRange(rowIndex, 9).setValue(pembayaran.diskon_nominal);
    if (pembayaran.total_bayar !== undefined) ordersSheet.getRange(rowIndex, 10).setValue(pembayaran.total_bayar);

    // Add Pembayaran record
    var payId = pembayaran.id || "pay-" + Utilities.getUuid().substring(0, 8);
    var payTime = pembayaran.waktu_bayar || new Date().toISOString();
    var kasirNama = session.user ? session.user.name : "Kasir";

    paySheet.appendRow([
      payId,
      orderId,
      pembayaran.metode,
      pembayaran.subtotal,
      pembayaran.pajak_persen,
      pembayaran.pajak_nominal,
      pembayaran.diskon_nominal,
      pembayaran.total_bayar,
      pembayaran.uang_diterima,
      pembayaran.kembalian,
      payTime,
      kasirNama
    ]);

    // Build complete updated order object for frontend state
    var itemsSheet = ss.getSheetByName("OrderItems");
    var itemsData = itemsSheet ? itemsSheet.getDataRange().getValues() : [];
    var orderItems = [];
    for (var it = 1; it < itemsData.length; it++) {
      if (itemsData[it][1] === orderId) {
        orderItems.push({
          id: itemsData[it][0],
          order_id: orderId,
          menu_id: itemsData[it][2],
          menu_nama: itemsData[it][3],
          harga: itemsData[it][4],
          qty: itemsData[it][5],
          subtotal: itemsData[it][6],
          catatan: itemsData[it][7]
        });
      }
    }

    var fullOrder = {
      id: orderId,
      nomor_struk: matchedRow[1],
      tipe: matchedRow[2],
      nomor_meja: matchedRow[3],
      nama_pelanggan: matchedRow[4],
      status: "selesai",
      subtotal: matchedRow[6],
      pajak_nominal: pembayaran.pajak_nominal !== undefined ? pembayaran.pajak_nominal : matchedRow[7],
      diskon_nominal: pembayaran.diskon_nominal !== undefined ? pembayaran.diskon_nominal : matchedRow[8],
      total: pembayaran.total_bayar !== undefined ? pembayaran.total_bayar : matchedRow[9],
      waktu_pesan: matchedRow[10],
      kasir_nama: kasirNama,
      sumber: matchedRow[12],
      items: orderItems,
      pembayaran: {
        id: payId,
        order_id: orderId,
        metode: pembayaran.metode,
        subtotal: pembayaran.subtotal,
        pajak_persen: pembayaran.pajak_persen,
        pajak_nominal: pembayaran.pajak_nominal,
        diskon_nominal: pembayaran.diskon_nominal,
        total_bayar: pembayaran.total_bayar,
        uang_diterima: pembayaran.uang_diterima,
        kembalian: pembayaran.kembalian,
        waktu_bayar: payTime,
        kasir_nama: kasirNama
      }
    };

    return {
      ok: true,
      data: {
        order_id: orderId,
        status: "selesai",
        order: fullOrder
      }
    };
  } finally {
    lock.releaseLock();
  }
}

function voidRefundOrderAction(session, payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    var orderId = payload.order_id;
    var tipe = payload.tipe; // 'void' | 'refund'
    var alasan = payload.alasan;
    var pin = payload.pin;

    var ss = SpreadsheetApp.openById(session.tenantSpreadsheetId);
    var pengaturanSheet = ss.getSheetByName("Pengaturan");
    var pinHash = pengaturanSheet.getRange(2, 9).getValue();
    var pinSalt = pengaturanSheet.getRange(2, 10).getValue();

    // Verify PIN with stored salt
    if (hashWithSalt(pin, pinSalt) !== pinHash) {
      return { ok: false, error: "PIN Supervisor tidak sesuai." };
    }

    var ordersSheet = ss.getSheetByName("Orders");
    var itemsSheet = ss.getSheetByName("OrderItems");
    var menuSheet = ss.getSheetByName("Menu");
    var bahanSheet = ss.getSheetByName("Bahan");
    var compSheet = ss.getSheetByName("Komposisi");
    var voidSheet = ss.getSheetByName("VoidRefundLog");
    var logSheet = ss.getSheetByName("StokLog");

    var ordersData = ordersSheet.getDataRange().getValues();
    var orderRow = -1;
    var targetTotal = 0;
    for (var i = 1; i < ordersData.length; i++) {
      if (ordersData[i][0] === orderId) {
        orderRow = i + 1;
        targetTotal = ordersData[i][9];
        if (ordersData[i][5] === "dibatalkan") {
          return { ok: false, error: "Pesanan sudah pernah dibatalkan sebelumnya." };
        }
        break;
      }
    }

    if (orderRow === -1) {
      return { ok: false, error: "Pesanan tidak ditemukan." };
    }

    // 1. Mark status as 'dibatalkan'
    ordersSheet.getRange(orderRow, 6).setValue("dibatalkan");

    // 2. Append to VoidRefundLog
    var logId = "vr-" + Utilities.getUuid().substring(0, 8);
    voidSheet.appendRow([
      logId,
      orderId,
      tipe,
      alasan,
      targetTotal,
      session.user ? session.user.name : "Supervisor",
      new Date().toISOString()
    ]);

    // 3. Return ingredient stock to Bahan & Menu
    var itemsData = itemsSheet.getDataRange().getValues();
    var compData = compSheet.getDataRange().getValues();

    var compsByMenu = {};
    for (var c = 1; c < compData.length; c++) {
      var mId = compData[c][1];
      if (!compsByMenu[mId]) compsByMenu[mId] = [];
      compsByMenu[mId].push({
        bahan_id: compData[c][2],
        jumlah: Number(compData[c][3]) || 0
      });
    }

    var returnBahan = {};
    var returnMenu = {};

    for (var it = 1; it < itemsData.length; it++) {
      if (itemsData[it][1] === orderId) {
        var menuTargetId = itemsData[it][2];
        var qty = Number(itemsData[it][5]) || 0;
        returnMenu[menuTargetId] = (returnMenu[menuTargetId] || 0) + qty;

        var recipe = compsByMenu[menuTargetId];
        if (recipe && recipe.length > 0) {
          for (var r = 0; r < recipe.length; r++) {
            var bId = recipe[r].bahan_id;
            var amountToReturn = recipe[r].jumlah * qty;
            returnBahan[bId] = (returnBahan[bId] || 0) + amountToReturn;
          }
        }
      }
    }

    // Restore to Bahan
    var bahanData = bahanSheet.getDataRange().getValues();
    for (var b = 1; b < bahanData.length; b++) {
      var bahanId = bahanData[b][0];
      if (returnBahan[bahanId]) {
        var curStok = Number(bahanData[b][4]) || 0;
        var restoredStok = curStok + returnBahan[bahanId];
        bahanSheet.getRange(b + 1, 5).setValue(restoredStok);

        logSheet.appendRow([
          "log-" + Utilities.getUuid().substring(0, 8),
          bahanId,
          returnBahan[bahanId],
          restoredStok,
          "void_refund",
          tipe.toUpperCase() + " #" + orderId,
          new Date().toISOString(),
          session.user ? session.user.name : "Supervisor"
        ]);
      }
    }

    // Restore to Menu
    var menuData = menuSheet.getDataRange().getValues();
    for (var m = 1; m < menuData.length; m++) {
      var mId = menuData[m][0];
      if (returnMenu[mId]) {
        var currentStok = Number(menuData[m][7]) || 0;
        menuSheet.getRange(m + 1, 8).setValue(currentStok + returnMenu[mId]);
      }
    }

    clearCached(tenantCacheKey("menu", session));
    clearCached(tenantCacheKey("stok-master", session));
    return {
      ok: true,
      data: {
        order_id: orderId,
        status: "dibatalkan",
        tipe: tipe
      }
    };
  } finally {
    lock.releaseLock();
  }
}
