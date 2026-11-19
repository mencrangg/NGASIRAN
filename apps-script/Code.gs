/**
 * NGASIRAN POS - Google Apps Script Backend (Code.gs)
 * Unified POST Dispatcher for Multi-Tenant Architecture (Phase 1 & 2)
 *
 * All client requests arrive via POST with text/plain (to bypass CORS preflight).
 * Request Body: JSON { action: string, token?: string, payload?: any }
 * Response Body: JSON { ok: boolean, data?: any, error?: string }
 */

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var rawContent = e && e.postData && e.postData.contents;
    if (!rawContent) {
      return jsonResponse({ ok: false, error: "Empty request payload" });
    }

    var request = JSON.parse(rawContent);
    var action = request.action;
    var token = request.token;
    var payload = request.payload || {};

    // 1. Public Actions (No Auth Token Required)
    if (action === "auth_login") {
      return jsonResponse(authLogin(payload));
    }
    if (action === "auth_register_owner") {
      return jsonResponse(authRegisterOwner(payload));
    }
    if (action === "qr_get_menu") {
      return jsonResponse(qrGetPublicMenu(payload));
    }
    if (action === "qr_create_order") {
      return jsonResponse(qrCreateOrder(payload));
    }

    // 2. Authenticated Actions (Validate Token & Extract Tenant + Role)
    if (!token) {
      return jsonResponse({ ok: false, error: "Unauthorized: Missing authentication token" });
    }

    var session = validateToken(token);
    if (!session.valid) {
      return jsonResponse({ ok: false, error: "Unauthorized: Invalid or expired session" });
    }

    // Dispatch authenticated action with validated session
    switch (action) {
      case "auth_verify_session":
        return jsonResponse({
          ok: true,
          data: { user: session.user, tenant: session.tenant }
        });

      // Settings Endpoints
      case "get_pengaturan":
        return jsonResponse(getPengaturanAction(session));
      case "update_pengaturan":
        return jsonResponse(updatePengaturanAction(session, payload));
      case "verify_pin":
        return jsonResponse(verifyPinAction(session, payload));
      case "change_pin":
        return jsonResponse(changePinAction(session, payload));

      // Menu Endpoints
      case "get_menu":
        return jsonResponse(getMenuAction(session));
      case "save_menu_item":
        return jsonResponse(saveMenuItemAction(session, payload));
      case "delete_menu_item":
        return jsonResponse(deleteMenuItemAction(session, payload));
      case "save_kategori_menu":
        return jsonResponse(saveKategoriMenuAction(session, payload));
      case "delete_kategori_menu":
        return jsonResponse(deleteKategoriMenuAction(session, payload));

      // Phase 2: Stock & Recipe Endpoints
      case "get_stok_bahan":
        return jsonResponse(getStokBahanAction(session, payload));
      case "save_bahan":
        return jsonResponse(saveBahanAction(session, payload));
      case "delete_bahan":
        return jsonResponse(deleteBahanAction(session, payload));
      case "save_kategori_bahan":
        return jsonResponse(saveKategoriBahanAction(session, payload));
      case "delete_kategori_bahan":
        return jsonResponse(deleteKategoriBahanAction(session, payload));
      case "save_satuan_bahan":
        return jsonResponse(saveSatuanBahanAction(session, payload));
      case "delete_satuan_bahan":
        return jsonResponse(deleteSatuanBahanAction(session, payload));
      case "adjust_stok_bahan":
        return jsonResponse(adjustStokBahanAction(session, payload));
      case "save_nota_pembelian":
        return jsonResponse(saveNotaPembelianAction(session, payload));
      case "save_komposisi":
        return jsonResponse(saveKomposisiAction(session, payload));
      case "get_stok_operasional":
        return jsonResponse(getStokOperasionalAction(session));
      case "save_stok_operasional":
        return jsonResponse(saveStokOperasionalAction(session, payload));
      case "delete_stok_operasional":
        return jsonResponse(deleteStokOperasionalAction(session, payload));
      case "adjust_stok_operasional":
        return jsonResponse(adjustStokOperasionalAction(session, payload));
      case "save_kategori_operasional":
        return jsonResponse(saveKategoriOperasionalAction(session, payload));
      case "delete_kategori_operasional":
        return jsonResponse(deleteKategoriOperasionalAction(session, payload));

      // Orders & Payments Endpoints
      case "get_orders":
        return jsonResponse(getOrdersAction(session, payload));
      case "create_order":
        return jsonResponse(createOrderAction(session, payload));
      case "update_order":
        return jsonResponse(updateOrderAction(session, payload));
      case "pay_order":
        return jsonResponse(payOrderAction(session, payload));
      case "void_refund_order":
        return jsonResponse(voidRefundOrderAction(session, payload));

      // Phase 3: Rekap & Finance Endpoints
      case "get_rekap_penjualan":
        return jsonResponse(getRekapPenjualanAction(session, payload));
      case "get_laporan_keuangan":
        return jsonResponse(getLaporanKeuanganAction(session, payload));
      case "save_pengeluaran":
        return jsonResponse(savePengeluaranAction(session, payload));
      case "delete_pengeluaran":
        return jsonResponse(deletePengeluaranAction(session, payload));
      case "save_kategori_pengeluaran":
        return jsonResponse(saveKategoriPengeluaranAction(session, payload));
      case "delete_kategori_pengeluaran":
        return jsonResponse(deleteKategoriPengeluaranAction(session, payload));

      // Phase 4: Staff, Shifts & Checklist Endpoints
      case "get_staff_list":
        return jsonResponse(getStaffListAction(session));
      case "save_staff":
        return jsonResponse(saveStaffAction(session, payload));
      case "toggle_staff_status":
        return jsonResponse(toggleStaffStatusAction(session, payload));
      case "delete_staff":
        return jsonResponse(deleteStaffAction(session, payload));
      case "get_jadwal_data":
        return jsonResponse(getJadwalDataAction(session));
      case "save_jadwal_roles":
        return jsonResponse(saveJadwalRolesAction(session, payload));
      case "save_shift":
        return jsonResponse(saveShiftAction(session, payload));
      case "delete_shift":
        return jsonResponse(deleteShiftAction(session, payload));
      case "save_jadwal_item":
        return jsonResponse(saveJadwalItemAction(session, payload));
      case "delete_jadwal_item":
        return jsonResponse(deleteJadwalItemAction(session, payload));
      case "save_tugas_masak":
        return jsonResponse(saveTugasMasakAction(session, payload));
      case "delete_tugas_masak":
        return jsonResponse(deleteTugasMasakAction(session, payload));
      case "get_checklist_data":
        return jsonResponse(getChecklistDataAction(session, payload));
      case "save_checklist_kategori":
        return jsonResponse(saveChecklistKategoriAction(session, payload));
      case "delete_checklist_kategori":
        return jsonResponse(deleteChecklistKategoriAction(session, payload));
      case "save_checklist_task":
        return jsonResponse(saveChecklistTaskAction(session, payload));
      case "delete_checklist_task":
        return jsonResponse(deleteChecklistTaskAction(session, payload));
      case "toggle_checklist_task":
        return jsonResponse(toggleChecklistTaskAction(session, payload));
      case "reset_checklist_today":
        return jsonResponse(resetChecklistTodayAction(session, payload));

      // Phase 5: Secure Server-Side AI Chatbot Endpoint
      case "chat":
        return jsonResponse(chatAction(session, payload));

      default:
        return jsonResponse({ ok: false, error: "Unknown action: " + action });
    }
  } catch (err) {
    return jsonResponse({ ok: false, error: "Server Exception: " + err.toString() });
  } finally {
    try {
      lock.releaseLock();
    } catch (e) {}
  }
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    ok: true,
    service: "NGASIRAN Google Apps Script API",
    phase: "Phase 1 & 2 Active",
    status: "active",
    timestamp: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Public QR Code Menu Reader for Customers
 */
function qrGetPublicMenu(payload) {
  var tenantCode = payload.tenant_code;
  var master = getMasterSpreadsheet();
  var tenantsSheet = master.getSheetByName("Tenants");
  var tenantsData = tenantsSheet.getDataRange().getValues();

  var tenantSpreadsheetId = null;
  var tenantName = "";

  for (var i = 1; i < tenantsData.length; i++) {
    if (tenantsData[i][1] === tenantCode) {
      tenantSpreadsheetId = tenantsData[i][4];
      tenantName = tenantsData[i][2];
      break;
    }
  }

  // If not found, use first tenant as fallback for preview
  if (!tenantSpreadsheetId && tenantsData.length > 1) {
    tenantSpreadsheetId = tenantsData[1][4];
    tenantName = tenantsData[1][2];
  }

  if (!tenantSpreadsheetId) {
    return { ok: false, error: "Tenant QR tidak ditemukan." };
  }

  var dummySession = {
    tenantSpreadsheetId: tenantSpreadsheetId,
    tenant: { name: tenantName, code: tenantCode }
  };

  var menuRes = getMenuAction(dummySession);
  return {
    ok: true,
    data: {
      tenant: { name: tenantName, code: tenantCode },
      categories: menuRes.data.categories,
      menu: menuRes.data.menu
    }
  };
}

/**
 * Public QR Code Order Creator for Customers
 */
function qrCreateOrder(payload) {
  var tenantCode = payload.tenant_code;
  var order = payload.order;

  var master = getMasterSpreadsheet();
  var tenantsSheet = master.getSheetByName("Tenants");
  var tenantsData = tenantsSheet.getDataRange().getValues();

  var tenantSpreadsheetId = null;
  for (var i = 1; i < tenantsData.length; i++) {
    if (tenantsData[i][1] === tenantCode) {
      tenantSpreadsheetId = tenantsData[i][4];
      break;
    }
  }

  if (!tenantSpreadsheetId && tenantsData.length > 1) {
    tenantSpreadsheetId = tenantsData[1][4];
  }

  if (!tenantSpreadsheetId) {
    return { ok: false, error: "Tenant QR tidak ditemukan." };
  }

  var dummySession = {
    tenantSpreadsheetId: tenantSpreadsheetId,
    user: { name: "QR Meja " + (order.nomor_meja || "-") }
  };

  order.sumber = "qr_customer";
  order.status = "belum_dibayar";

  return createOrderAction(dummySession, { order: order });
}
