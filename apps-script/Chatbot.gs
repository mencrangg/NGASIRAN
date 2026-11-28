/**
 * NGASIRAN POS - Google Apps Script Backend (Chatbot.gs)
 * Secure Server-Side Groq AI Assistant with Real Read-Only Tool Calling
 *
 * Security & Architecture:
 * - GROQ_API_KEY is read strictly from PropertiesService.getScriptProperties()
 * - Never exposes API keys to client browsers
 * - Read-only tool access isolated strictly to the authenticated tenant
 * - RBAC enforcement: Blocks financial/omzet data for Staff role
 * - Default GROQ_MODEL: openai/gpt-oss-120b (overridable via Script Properties)
 */

var CHATBOT_TOOLS = [
  {
    type: "function",
    function: {
      name: "get_stok_bahan",
      description: "Mengecek ketersediaan stok bahan baku gudang/dapur, status stok menipis, atau stok habis.",
      parameters: {
        type: "object",
        properties: {
          nama_bahan: {
            type: "string",
            description: "Nama bahan spesifik yang ingin dicari (misal: 'biji kopi', 'susu', 'sirup aren'). Kosongkan untuk melihat seluruh bahan."
          },
          hanya_menipis: {
            type: "boolean",
            description: "Jika bernilai true, hanya tampilkan bahan baku yang stoknya di bawah batas minimum atau habis."
          }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_stok_menu",
      description: "Mengecek daftar menu makanan/minuman, harga jual, ketersediaan porsi, dan status aktif.",
      parameters: {
        type: "object",
        properties: {
          nama_menu: {
            type: "string",
            description: "Nama menu spesifik yang ingin dicari (misal: 'Es Kopi Susu Aren'). Kosongkan untuk semua menu."
          }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_rekap_penjualan",
      description: "Melihat rekap omzet kasir, total transaksi lunas, rata-rata transaksi (AOV), dan metode pembayaran. DILARANG untuk akun Staff.",
      parameters: {
        type: "object",
        properties: {
          periode: {
            type: "string",
            enum: ["today", "7days", "30days", "month"],
            description: "Periode rekap: 'today' (hari ini), '7days' (7 hari terakhir), '30days' (30 hari terakhir), atau 'month' (bulan ini)."
          }
        }
      }
    }
  },
  {
    type: "function",
    function: {
      name: "get_order_terbaru",
      description: "Melihat riwayat pesanan transaksi terbaru di kasir untuk outlet kafe ini.",
      parameters: {
        type: "object",
        properties: {
          limit: {
            type: "number",
            description: "Jumlah pesanan terbaru yang ingin diambil (default: 5)."
          }
        }
      }
    }
  }
];

/**
 * Executes a tool call read-only against the tenant's spreadsheet.
 */
function executeChatbotTool(session, toolName, args) {
  var ss = getTenantSpreadsheet(session);
  args = args || {};

  switch (toolName) {
    case "get_stok_bahan": {
      var bahanSheet = ss.getSheetByName("Bahan");
      if (!bahanSheet || bahanSheet.getLastRow() < 2) {
        return { data: [], message: "Belum ada data stok bahan baku." };
      }
      var rows = getSheetDataAsObjects(bahanSheet);
      var result = [];
      var search = (args.nama_bahan || "").toLowerCase();
      var hanyaMenipis = Boolean(args.hanya_menipis);

      for (var i = 0; i < rows.length; i++) {
        var b = rows[i];
        var nama = String(b.nama || "");
        var stok = Number(b.stok_saat_ini) || 0;
        var batas = Number(b.batas_minimum) || 0;

        if (search && nama.toLowerCase().indexOf(search) === -1) {
          continue;
        }
        if (hanyaMenipis && stok > batas) {
          continue;
        }

        var status = "AMAN";
        if (stok <= 0) status = "HABIS / DEFISIT";
        else if (stok <= batas) status = "MENIPIS";

        result.push({
          nama: nama,
          stok_saat_ini: stok + " " + (b.satuan || "pcs"),
          batas_minimum: batas + " " + (b.satuan || "pcs"),
          status: status
        });
      }
      return { total: result.length, bahan: result.slice(0, 15) };
    }

    case "get_stok_menu": {
      var menuSheet = ss.getSheetByName("Menu");
      if (!menuSheet || menuSheet.getLastRow() < 2) {
        return { data: [], message: "Belum ada daftar menu." };
      }
      var menuRows = getSheetDataAsObjects(menuSheet);
      var mResult = [];
      var mSearch = (args.nama_menu || "").toLowerCase();

      for (var j = 0; j < menuRows.length; j++) {
        var m = menuRows[j];
        var mNama = String(m.nama || "");
        if (mSearch && mNama.toLowerCase().indexOf(mSearch) === -1) {
          continue;
        }
        mResult.push({
          nama: mNama,
          harga: Number(m.harga) || 0,
          tersedia: m.tersedia === true || m.tersedia === "true",
          sisa_stok_porsi: m.stok !== undefined && m.stok !== "" ? Number(m.stok) : "Tanpa batas"
        });
      }
      return { total: mResult.length, menu: mResult.slice(0, 15) };
    }

    case "get_rekap_penjualan": {
      // Role-Based Access Control: Block financial data for Staff
      var userRole = session.role || (session.user && session.user.role);
      if (userRole === "staff") {
        return {
          error: "AKSES DITOLAK: Akun dengan peran 'Staff Kasir' tidak memiliki hak akses untuk melihat data keuangan atau omzet toko. Jelaskan dengan sopan bahwa data finansial hanya dapat dibuka oleh Owner dan Admin."
        };
      }

      var periode = args.periode || "today";
      var rekap = getRekapPenjualanAction(session, { period: periode });
      if (rekap && rekap.ok && rekap.data) {
        var d = rekap.data;
        return {
          periode: d.periode,
          total_omzet: d.total_omzet,
          total_transaksi: d.total_transaksi,
          rata_rata_transaksi: d.rata_rata_transaksi,
          metode_pembayaran: (d.metode_pembayaran || []).map(function(mp) {
            return { metode: mp.label, total: mp.total_nominal, persentase: mp.percentage + "%" };
          }),
          best_sellers: (d.best_sellers || []).slice(0, 5).map(function(bs) {
            return { menu: bs.menu_nama, porsi: bs.total_qty, omzet: bs.total_revenue };
          })
        };
      }
      return { error: "Gagal mengambil data rekap penjualan." };
    }

    case "get_order_terbaru": {
      var ordersSheet = ss.getSheetByName("Orders");
      if (!ordersSheet || ordersSheet.getLastRow() < 2) {
        return { orders: [], message: "Belum ada pesanan masuk." };
      }
      var oRows = getSheetDataAsObjects(ordersSheet);
      var limit = Number(args.limit) || 5;
      var sortedOrders = oRows.reverse().slice(0, limit).map(function(ord) {
        return {
          nomor_struk: ord.nomor_struk,
          tipe: ord.tipe,
          nomor_meja: ord.nomor_meja || "-",
          total: Number(ord.total) || 0,
          status: ord.status,
          waktu: ord.waktu_pesan,
          kasir: ord.kasir_nama || "Kasir"
        };
      });
      return { total: sortedOrders.length, orders: sortedOrders };
    }

    default:
      return { error: "Tool '" + toolName + "' tidak ditemukan." };
  }
}

/**
 * Main action: chat
 * Called via POST { action: "chat", token, payload: { message, history } }
 */
function chatAction(session, payload) {
  if (!session || (session.role !== "owner" && session.role !== "admin")) {
    return { ok: false, error: "Akses ditolak: Chatbot hanya untuk Owner dan Admin." };
  }
  var props = PropertiesService.getScriptProperties();
  var groqApiKey = props.getProperty("GROQ_API_KEY");
  var groqModel = props.getProperty("GROQ_MODEL") || "openai/gpt-oss-120b";

  if (!groqApiKey || !groqApiKey.trim()) {
    return {
      ok: false,
      error: "GROQ_API_KEY belum dikonfigurasi di Script Properties backend. Silakan buka Project Settings > Script Properties pada Google Apps Script dan tambahkan properti GROQ_API_KEY."
    };
  }

  var userMessage = payload && payload.message ? String(payload.message).trim() : "";
  if (!userMessage) {
    return { ok: false, error: "Pesan tidak boleh kosong." };
  }

  var tenantName = session.tenant && session.tenant.name ? session.tenant.name : "NGASIRAN POS";
  var userName = session.user && session.user.name ? session.user.name : "Pengguna";
  var userRole = session.role || (session.user && session.user.role) || "staff";

  var systemPrompt = "Anda adalah NGASIRAN AI Bot, asisten kasir dan operasional resto/kafe untuk outlet '" + tenantName + "'.\n" +
    "Pengguna saat ini: " + userName + " (Peran: " + userRole + ").\n" +
    "ATURAN OPERASIONAL PENTING:\n" +
    "1. Panggil tools yang relevan untuk mengambil data riil toko (get_stok_bahan, get_stok_menu, get_rekap_penjualan, get_order_terbaru). Jangan pernah mengarang angka atau data!\n" +
    "2. PROTEKSI KEUANGAN: Jika peran pengguna adalah 'staff', pengguna DILARANG melihat omzet penjualan atau data finansial. Tool get_rekap_penjualan akan menolak akses jika dipanggil oleh staff. Sampaikan penolakan dengan sopan dan jelaskan bahwa data omzet hanya dapat diakses oleh Owner dan Admin.\n" +
    "3. Jawab dalam Bahasa Indonesia yang ramah, ringkas, dan jelas menggunakan format markdown bullet point.";

  var currentMessages = [
    { role: "system", content: systemPrompt }
  ];

  // Append history if provided
  var rawHistory = (payload && Array.isArray(payload.history)) ? payload.history : [];
  for (var h = 0; h < rawHistory.length; h++) {
    var hm = rawHistory[h];
    if (hm && (hm.role === "user" || hm.role === "assistant") && hm.content) {
      currentMessages.push({ role: hm.role, content: String(hm.content) });
    }
  }

  currentMessages.push({ role: "user", content: userMessage });

  var toolsUsed = [];

  // Sequential tool resolution loop (max 4 turns)
  for (var step = 0; step < 4; step++) {
    var body = {
      model: groqModel,
      messages: currentMessages,
      tools: CHATBOT_TOOLS,
      tool_choice: "auto",
      temperature: 0.3,
      max_tokens: 1024
    };

    var response = null;
    try {
      response = UrlFetchApp.fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "post",
        contentType: "application/json",
        headers: {
          "Authorization": "Bearer " + groqApiKey.trim()
        },
        payload: JSON.stringify(body),
        muteHttpExceptions: true
      });
    } catch (fetchErr) {
      return { ok: false, error: "Gagal menghubungi Groq Cloud API: " + fetchErr.toString() };
    }

    var code = response.getResponseCode();
    var respText = response.getContentText();

    if (code !== 200) {
      var parsedErr = "";
      try {
        var errObj = JSON.parse(respText);
        parsedErr = errObj.error && errObj.error.message ? errObj.error.message : respText;
      } catch (e) {
        parsedErr = respText;
      }
      return { ok: false, error: "Groq API Error (" + code + "): " + parsedErr };
    }

    var resultJson = null;
    try {
      resultJson = JSON.parse(respText);
    } catch (jsonErr) {
      return { ok: false, error: "Respon dari Groq tidak valid JSON." };
    }

    var choice = resultJson.choices && resultJson.choices[0];
    if (!choice || !choice.message) {
      return { ok: false, error: "Tidak ada balasan dari Groq." };
    }

    var choiceMsg = choice.message;

    // If Groq decided to invoke tool calling
    if (choiceMsg.tool_calls && choiceMsg.tool_calls.length > 0) {
      currentMessages.push(choiceMsg);

      for (var t = 0; t < choiceMsg.tool_calls.length; t++) {
        var tc = choiceMsg.tool_calls[t];
        var toolName = tc.function.name;
        var toolArgs = {};
        try {
          toolArgs = JSON.parse(tc.function.arguments || "{}");
        } catch (e) {
          toolArgs = {};
        }

        if (toolsUsed.indexOf(toolName) === -1) {
          toolsUsed.push(toolName);
        }

        var execResult = executeChatbotTool(session, toolName, toolArgs);

        currentMessages.push({
          role: "tool",
          tool_call_id: tc.id,
          name: toolName,
          content: JSON.stringify(execResult)
        });
      }
      continue;
    }

    // Assistant provided final content
    return {
      ok: true,
      data: {
        reply: choiceMsg.content || "",
        tools_used: toolsUsed
      }
    };
  }

  return {
    ok: true,
    data: {
      reply: "Maaf, proses tool calling melebihi batas iterasi.",
      tools_used: toolsUsed
    }
  };
}
