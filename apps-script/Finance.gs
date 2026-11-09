/**
 * NGASIRAN POS - Google Apps Script Backend (Finance.gs)
 * Phase 3: Rekap Penjualan, Tren Harian, Rush Hour & Laporan Laba/Rugi
 *
 * Reads Orders, VoidLogs, and Pengeluaran sheets from the tenant spreadsheet.
 */

/**
 * Action: get_rekap_penjualan
 * Accessible by all roles (Owner, Admin, Kasir/Staff)
 */
function getRekapPenjualanAction(session, payload) {
  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);
  var ordersSheet = ss.getSheetByName("Orders");
  var voidSheet = ss.getSheetByName("VoidLogs");

  var period = (payload && payload.period) || "today";
  var now = new Date();
  var cutoff = new Date();

  if (period === "today") {
    cutoff.setHours(0, 0, 0, 0);
  } else if (period === "7days") {
    cutoff.setDate(now.getDate() - 7);
  } else if (period === "30days") {
    cutoff.setDate(now.getDate() - 30);
  } else if (period === "month") {
    cutoff = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  var orders = [];
  if (ordersSheet && ordersSheet.getLastRow() > 1) {
    var rawOrders = getSheetDataAsObjects(ordersSheet);
    orders = rawOrders.map(function(row) {
      if (typeof row.items === "string") {
        try { row.items = JSON.parse(row.items); } catch(e) { row.items = []; }
      }
      return row;
    });
  }

  var voidLogs = [];
  if (voidSheet && voidSheet.getLastRow() > 1) {
    voidLogs = getSheetDataAsObjects(voidSheet);
  }

  // Filter completed orders in period
  var completedOrders = orders.filter(function(o) {
    if (o.status !== "selesai") return false;
    var d = new Date(o.waktu_pesan || o.waktu_bayar);
    return d >= cutoff;
  });

  var totalOmzet = completedOrders.reduce(function(sum, o) {
    return sum + (Number(o.total) || 0);
  }, 0);

  var totalTransaksi = completedOrders.length;
  var rataRata = totalTransaksi > 0 ? Math.round(totalOmzet / totalTransaksi) : 0;

  // Best sellers map
  var itemMap = {};
  completedOrders.forEach(function(o) {
    if (Array.isArray(o.items)) {
      o.items.forEach(function(it) {
        var mId = it.menu_id;
        if (!itemMap[mId]) {
          itemMap[mId] = {
            menu_id: mId,
            menu_nama: it.menu_nama,
            total_qty: 0,
            total_revenue: 0
          };
        }
        itemMap[mId].total_qty += Number(it.qty) || 0;
        itemMap[mId].total_revenue += Number(it.subtotal) || 0;
      });
    }
  });

  var bestSellers = Object.keys(itemMap).map(function(k) {
    return itemMap[k];
  }).sort(function(a, b) {
    return b.total_qty - a.total_qty;
  }).slice(0, 6);

  // Payment Breakdown
  var paymentCounts = {
    tunai: { count: 0, nominal: 0 },
    qris: { count: 0, nominal: 0 },
    transfer: { count: 0, nominal: 0 }
  };

  completedOrders.forEach(function(o) {
    var method = (o.metode_pembayaran || "tunai").toLowerCase();
    if (!paymentCounts[method]) {
      paymentCounts[method] = { count: 0, nominal: 0 };
    }
    paymentCounts[method].count += 1;
    paymentCounts[method].nominal += (Number(o.total) || 0);
  });

  var paymentBreakdown = [
    {
      metode: "tunai",
      label: "Tunai (Cash)",
      count: paymentCounts.tunai.count,
      total_nominal: paymentCounts.tunai.nominal,
      percentage: totalOmzet > 0 ? Math.round((paymentCounts.tunai.nominal / totalOmzet) * 100) : 0
    },
    {
      metode: "qris",
      label: "QRIS",
      count: paymentCounts.qris.count,
      total_nominal: paymentCounts.qris.nominal,
      percentage: totalOmzet > 0 ? Math.round((paymentCounts.qris.nominal / totalOmzet) * 100) : 0
    },
    {
      metode: "transfer",
      label: "Transfer Bank",
      count: paymentCounts.transfer.count,
      total_nominal: paymentCounts.transfer.nominal,
      percentage: totalOmzet > 0 ? Math.round((paymentCounts.transfer.nominal / totalOmzet) * 100) : 0
    }
  ];

  // Void & Refund summary
  var periodVoids = voidLogs.filter(function(v) {
    return new Date(v.waktu) >= cutoff;
  });
  var voidItems = periodVoids.filter(function(v) { return v.tipe === "void"; });
  var refundItems = periodVoids.filter(function(v) { return v.tipe === "refund"; });

  // Hourly Distribution (08:00 to 22:00)
  var hourly = {};
  for (var h = 8; h <= 22; h++) {
    hourly[h] = { count: 0, omzet: 0 };
  }
  completedOrders.forEach(function(o) {
    var orderHour = new Date(o.waktu_pesan).getHours();
    if (hourly[orderHour]) {
      hourly[orderHour].count += 1;
      hourly[orderHour].omzet += (Number(o.total) || 0);
    }
  });

  var hourlyDistribution = Object.keys(hourly).map(function(hourStr) {
    var hNum = parseInt(hourStr, 10);
    return {
      hour: hNum,
      label: (hNum < 10 ? "0" + hNum : "" + hNum) + ":00",
      order_count: hourly[hNum].count,
      total_omzet: hourly[hNum].omzet
    };
  });

  // Daily Trends (past 7 days)
  var dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  var dailyTrends = [];
  for (var i = 6; i >= 0; i--) {
    var d = new Date();
    d.setDate(now.getDate() - i);
    var ymd = d.toISOString().split("T")[0];
    var dayLabel = dayNames[d.getDay()];

    var dayOrders = orders.filter(function(o) {
      return o.status === "selesai" && (o.waktu_pesan || "").indexOf(ymd) === 0;
    });

    var dayTotal = dayOrders.reduce(function(sum, o) {
      return sum + (Number(o.total) || 0);
    }, 0);

    dailyTrends.push({
      date: ymd,
      dayLabel: dayLabel,
      total_omzet: dayTotal,
      order_count: dayOrders.length
    });
  }

  return {
    ok: true,
    data: {
      periode: period,
      total_omzet: totalOmzet,
      total_transaksi: totalTransaksi,
      rata_rata_transaksi: rataRata,
      best_sellers: bestSellers,
      metode_pembayaran: paymentBreakdown,
      void_count: voidItems.length,
      void_nominal: voidItems.reduce(function(sum, v) { return sum + (Number(v.nominal) || 0); }, 0),
      refund_count: refundItems.length,
      refund_nominal: refundItems.reduce(function(sum, v) { return sum + (Number(v.nominal) || 0); }, 0),
      hourly_distribution: hourlyDistribution,
      daily_trends: dailyTrends
    }
  };
}

/**
 * Action: get_laporan_keuangan
 * Restricted to Owner and Admin roles.
 */
function getLaporanKeuanganAction(session, payload) {
  if (session.user.role === "staff") {
    return {
      ok: false,
      error: "Akses ditolak: Laporan Keuangan hanya dapat diakses oleh Owner dan Admin."
    };
  }

  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);
  var ordersSheet = ss.getSheetByName("Orders");
  var voidSheet = ss.getSheetByName("VoidLogs");
  var expSheet = ss.getSheetByName("Pengeluaran");
  var catSheet = ss.getSheetByName("KategoriPengeluaran");

  var period = (payload && payload.period) || "month";
  var now = new Date();
  var cutoff = new Date();

  if (period === "today") {
    cutoff.setHours(0, 0, 0, 0);
  } else if (period === "7days") {
    cutoff.setDate(now.getDate() - 7);
  } else if (period === "30days") {
    cutoff.setDate(now.getDate() - 30);
  } else if (period === "month") {
    cutoff = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  // 1. Orders / Gross Sales
  var orders = (ordersSheet && ordersSheet.getLastRow() > 1) ? getSheetDataAsObjects(ordersSheet) : [];
  var completedOrders = orders.filter(function(o) {
    return o.status === "selesai" && new Date(o.waktu_pesan || o.waktu_bayar) >= cutoff;
  });
  var grossSales = completedOrders.reduce(function(sum, o) {
    return sum + (Number(o.total) || 0);
  }, 0);

  // 2. Refunds
  var voidLogs = (voidSheet && voidSheet.getLastRow() > 1) ? getSheetDataAsObjects(voidSheet) : [];
  var periodRefunds = voidLogs.filter(function(v) {
    return v.tipe === "refund" && new Date(v.waktu) >= cutoff;
  });
  var totalRefund = periodRefunds.reduce(function(sum, v) {
    return sum + (Number(v.nominal) || 0);
  }, 0);

  var netSales = grossSales - totalRefund;

  // 3. Expenses
  var rawExpenses = (expSheet && expSheet.getLastRow() > 1) ? getSheetDataAsObjects(expSheet) : [];
  var categories = (catSheet && catSheet.getLastRow() > 1) ? getSheetDataAsObjects(catSheet) : [
    { id: "kp-1", nama: "Bahan Baku & Dapur" },
    { id: "kp-2", nama: "Gaji & Upah Karyawan" },
    { id: "kp-3", nama: "Sewa Tempat" },
    { id: "kp-4", nama: "Listrik, Air & Internet" },
    { id: "kp-5", nama: "Operasional & Plastik" },
    { id: "kp-6", nama: "Lain-lain" }
  ];

  var catMap = {};
  categories.forEach(function(c) {
    catMap[c.id] = c.nama;
  });

  var periodExpenses = rawExpenses.filter(function(e) {
    return new Date(e.tanggal) >= cutoff;
  }).map(function(e) {
    e.kategori_nama = catMap[e.kategori_id] || "Umum";
    e.nominal = Number(e.nominal) || 0;
    return e;
  }).sort(function(a, b) {
    return new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime();
  });

  var totalExpenses = periodExpenses.reduce(function(sum, e) {
    return sum + e.nominal;
  }, 0);

  var netProfit = netSales - totalExpenses;
  var profitMargin = netSales > 0 ? Math.round((netProfit / netSales) * 100) : 0;

  // Expenses per category
  var catTotals = {};
  periodExpenses.forEach(function(e) {
    catTotals[e.kategori_id] = (catTotals[e.kategori_id] || 0) + e.nominal;
  });

  var expenseByCategory = categories.map(function(c) {
    var tot = catTotals[c.id] || 0;
    return {
      kategori_nama: c.nama,
      total: tot,
      percentage: totalExpenses > 0 ? Math.round((tot / totalExpenses) * 100) : 0
    };
  }).filter(function(c) { return c.total > 0; });

  return {
    ok: true,
    data: {
      report: {
        periode: period,
        pendapatan_kotor: grossSales,
        total_refund: totalRefund,
        pendapatan_bersih: netSales,
        total_pengeluaran: totalExpenses,
        laba_bersih: netProfit,
        profit_margin_persen: profitMargin,
        pengeluaran_list: periodExpenses,
        pengeluaran_per_kategori: expenseByCategory
      },
      categories: categories
    }
  };
}

/**
 * Action: save_pengeluaran
 * Restricted to Owner and Admin roles.
 */
function savePengeluaranAction(session, payload) {
  if (session.user.role === "staff") {
    return { ok: false, error: "Akses ditolak: Hanya Owner dan Admin yang dapat mencatat pengeluaran." };
  }

  var item = payload && payload.pengeluaran;
  if (!item || !item.keterangan || !item.nominal) {
    return { ok: false, error: "Keterangan dan nominal pengeluaran wajib diisi." };
  }

  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);
  var expSheet = ss.getSheetByName("Pengeluaran");
  if (!expSheet) {
    expSheet = ss.insertSheet("Pengeluaran");
    expSheet.appendRow(["id", "kategori_id", "keterangan", "nominal", "tanggal", "petugas_nama"]);
  }

  var id = item.id || "exp-" + new Date().getTime();
  var tanggal = item.tanggal || new Date().toISOString();
  var petugas = session.user.name || "Kasir";

  if (item.id) {
    // Update existing row
    var data = expSheet.getDataRange().getValues();
    for (var r = 1; r < data.length; r++) {
      if (data[r][0] === item.id) {
        expSheet.getRange(r + 1, 1, 1, 6).setValues([[
          id, item.kategori_id, item.keterangan, Number(item.nominal), tanggal, petugas
        ]]);
        return { ok: true, data: { pengeluaran: item } };
      }
    }
  }

  // Append new row
  expSheet.appendRow([id, item.kategori_id, item.keterangan, Number(item.nominal), tanggal, petugas]);
  return { ok: true, data: { pengeluaran: item } };
}

/**
 * Action: delete_pengeluaran
 * Restricted to Owner and Admin roles.
 */
function deletePengeluaranAction(session, payload) {
  if (session.user.role === "staff") {
    return { ok: false, error: "Akses ditolak." };
  }

  var id = payload && payload.id;
  if (!id) return { ok: false, error: "ID pengeluaran tidak disertakan." };

  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);
  var expSheet = ss.getSheetByName("Pengeluaran");
  if (!expSheet) return { ok: true, data: { id: id } };

  var data = expSheet.getDataRange().getValues();
  for (var r = 1; r < data.length; r++) {
    if (data[r][0] === id) {
      expSheet.deleteRow(r + 1);
      return { ok: true, data: { id: id } };
    }
  }

  return { ok: true, data: { id: id } };
}

/**
 * Action: save_kategori_pengeluaran
 */
function saveKategoriPengeluaranAction(session, payload) {
  var nama = payload && payload.nama;
  if (!nama || !nama.trim()) {
    return { ok: false, error: "Nama kategori pengeluaran wajib diisi." };
  }

  var ss = getTenantSpreadsheet(session.tenant.spreadsheet_id);
  var catSheet = ss.getSheetByName("KategoriPengeluaran");
  if (!catSheet) {
    catSheet = ss.insertSheet("KategoriPengeluaran");
    catSheet.appendRow(["id", "nama"]);
  }

  var newCat = {
    id: "kp-" + new Date().getTime(),
    nama: nama.trim()
  };

  catSheet.appendRow([newCat.id, newCat.nama]);
  return { ok: true, data: { category: newCat } };
}
