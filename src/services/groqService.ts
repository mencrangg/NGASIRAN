/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * NGASIRAN POS - Phase 5: Groq AI Chatbot Service with Tool Calling
 * Connects to Groq Cloud API (Llama 3.3 70B Versatile) or Smart Local Engine Fallback.
 */

import { apiRequest } from '../api/client';
import { formatRupiah } from '../lib/currency';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: string;
  timestamp: string;
  toolCalls?: ToolCall[];
  toolResults?: ToolResult[];
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, any>;
}

export interface ToolResult {
  toolCallId: string;
  name: string;
  result: any;
  summary: string;
}

// Tool Definitions for Groq Function Calling (OpenAI-compatible schema)
export const GROQ_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'cek_stok_bahan',
      description: 'Mengecek ketersediaan stok bahan baku gudang/dapur, status stok menipis (dibawah batas minimum), atau stok minus.',
      parameters: {
        type: 'object',
        properties: {
          nama_bahan: {
            type: 'string',
            description: 'Nama bahan spesifik yang ingin dicari (misal: "biji kopi", "susu", "sirup aren", "croissant"). Kosongkan untuk melihat seluruh bahan.',
          },
          hanya_menipis: {
            type: 'boolean',
            description: 'Jika bernilai true, hanya tampilkan bahan baku yang stoknya di bawah batas minimum atau habis.',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'cek_omzet_penjualan',
      description: 'Melihat ringkasan omzet kasir, total transaksi selesai, rata-rata transaksi (AOV), dan breakdown metode pembayaran.',
      parameters: {
        type: 'object',
        properties: {
          periode: {
            type: 'string',
            enum: ['today', '7days', '30days', 'month'],
            description: 'Periode waktu perhitungan omzet: "today" (hari ini), "7days" (7 hari terakhir), "30days" (30 hari terakhir), atau "month" (bulan ini).',
          },
        },
        required: ['periode'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'cek_menu_terlaris',
      description: 'Menampilkan daftar menu makanan/minuman terlaris (Best Sellers) berdasarkan jumlah porsi terjual dan total omzet.',
      parameters: {
        type: 'object',
        properties: {
          periode: {
            type: 'string',
            enum: ['today', '7days', '30days', 'month'],
            description: 'Periode waktu: today, 7days, 30days, atau month.',
          },
          limit: {
            type: 'number',
            description: 'Jumlah menu terlaris yang ingin ditampilkan (default: 5).',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'cek_stok_menu_porsi',
      description: 'Menghitung estimasi sisa porsi menu yang dapat dibuat berdasarkan formula resep komposisi dan sisa stok bahan baku saat ini.',
      parameters: {
        type: 'object',
        properties: {
          nama_menu: {
            type: 'string',
            description: 'Nama menu yang ingin dicek sisa porsinya (misal: "Es Kopi Susu Gula Aren", "Croissant", "Matcha Oat Latte").',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'cek_jadwal_shift',
      description: 'Melihat jadwal giliran kerja shift kasir/barista dan tugas masak prep dapur untuk hari tertentu atau hari ini.',
      parameters: {
        type: 'object',
        properties: {
          hari: {
            type: 'string',
            enum: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'],
            description: 'Nama hari: Senin, Selasa, Rabu, Kamis, Jumat, Sabtu, atau Minggu. Kosongkan untuk hari ini.',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'cek_checklist_operasional',
      description: 'Mengecek status pengerjaan checklist operasional harian (opening buka kafe, closing tutup kafe, sanitasi) beserta nama petugas yang telah mencentang.',
      parameters: {
        type: 'object',
        properties: {
          kategori: {
            type: 'string',
            description: 'Filter kategori: "Opening", "Closing", atau "Sanitasi". Kosongkan untuk melihat semua.',
          },
        },
      },
    },
  },
];

// Helper to get Indonesian day name
export function getIndonesianDayName(date = new Date()): 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' | 'Minggu' {
  const days: ('Minggu' | 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu')[] = [
    'Minggu',
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
    'Sabtu',
  ];
  return days[date.getDay()] as any;
}

/**
 * Executes a Tool Call locally against the unified API layer
 */
export async function executeToolCall(toolCall: ToolCall): Promise<ToolResult> {
  const { name, arguments: args } = toolCall;

  try {
    switch (name) {
      case 'cek_stok_bahan': {
        const res = await apiRequest('get_stok_bahan');
        if (!res.ok || !res.data) {
          return {
            toolCallId: toolCall.id,
            name,
            result: { error: res.error || 'Gagal mengambil data stok' },
            summary: 'Gagal membaca stok bahan baku',
          };
        }

        let bahanList: any[] = res.data.bahan || [];
        if (args.nama_bahan) {
          const q = args.nama_bahan.toLowerCase();
          bahanList = bahanList.filter((b) => b.nama.toLowerCase().includes(q));
        }

        if (args.hanya_menipis) {
          bahanList = bahanList.filter((b) => b.stok_saat_ini <= b.batas_minimum);
        }

        const formatted = bahanList.map((b) => ({
          nama: b.nama,
          stok_saat_ini: `${b.stok_saat_ini} ${b.satuan}`,
          batas_minimum: `${b.batas_minimum} ${b.satuan}`,
          status:
            b.stok_saat_ini <= 0
              ? 'HABIS (MINUS)'
              : b.stok_saat_ini <= b.batas_minimum
              ? 'MENIPIS'
              : 'AMAN',
        }));

        const lowCount = bahanList.filter((b) => b.stok_saat_ini <= b.batas_minimum).length;
        return {
          toolCallId: toolCall.id,
          name,
          result: formatted,
          summary: `Ditemukan ${bahanList.length} bahan baku (${lowCount} menipis/habis)`,
        };
      }

      case 'cek_omzet_penjualan': {
        const periode = args.periode || 'today';
        const res = await apiRequest('get_rekap_penjualan', { period: periode });
        if (!res.ok || !res.data) {
          return {
            toolCallId: toolCall.id,
            name,
            result: { error: res.error || 'Gagal mengambil data omzet' },
            summary: `Gagal membaca omzet untuk periode ${periode}`,
          };
        }

        const d = res.data;
        const result = {
          periode: d.periode,
          total_omzet: formatRupiah(d.total_omzet),
          total_omzet_raw: d.total_omzet,
          total_transaksi: `${d.total_transaksi} struk`,
          rata_rata_transaksi: formatRupiah(d.rata_rata_transaksi),
          metode_pembayaran: d.metode_pembayaran.map((m: any) => ({
            metode: m.label,
            total: formatRupiah(m.total_nominal),
            persentase: `${m.percentage}%`,
            transaksi: `${m.count}x`,
          })),
          void_refund: `${d.void_count} void (${formatRupiah(d.void_nominal)}), ${d.refund_count} retur (${formatRupiah(d.refund_nominal)})`,
        };

        return {
          toolCallId: toolCall.id,
          name,
          result,
          summary: `Omzet ${periode.toUpperCase()}: ${result.total_omzet} (${result.total_transaksi})`,
        };
      }

      case 'cek_menu_terlaris': {
        const periode = args.periode || 'today';
        const limit = args.limit || 5;
        const res = await apiRequest('get_rekap_penjualan', { period: periode });
        if (!res.ok || !res.data) {
          return {
            toolCallId: toolCall.id,
            name,
            result: { error: res.error },
            summary: 'Gagal mengambil menu terlaris',
          };
        }

        const best = (res.data.best_sellers || []).slice(0, limit).map((m: any, idx: number) => ({
          peringkat: `#${idx + 1}`,
          menu: m.menu_nama,
          porsi_terjual: `${m.total_qty} porsi`,
          total_omzet: formatRupiah(m.total_revenue),
        }));

        return {
          toolCallId: toolCall.id,
          name,
          result: best,
          summary: `Top ${best.length} Menu Terlaris (${periode})`,
        };
      }

      case 'cek_stok_menu_porsi': {
        const res = await apiRequest('get_menu');
        if (!res.ok || !res.data) {
          return {
            toolCallId: toolCall.id,
            name,
            result: { error: res.error },
            summary: 'Gagal menghitung stok menu',
          };
        }

        let menuList = res.data.menu || [];
        if (args.nama_menu) {
          const q = args.nama_menu.toLowerCase();
          menuList = menuList.filter((m: any) => m.nama.toLowerCase().includes(q));
        }

        const result = menuList.map((m: any) => ({
          nama: m.nama,
          harga: formatRupiah(m.harga),
          sisa_porsi_tersedia: m.stok !== undefined ? `${m.stok} porsi` : 'Tanpa batas',
          status: m.stok !== undefined && m.stok <= 0 ? 'HABIS / INGREDIENT DEFISIT' : 'TERSEDIA',
        }));

        return {
          toolCallId: toolCall.id,
          name,
          result,
          summary: `Estimasi sisa porsi untuk ${result.length} menu`,
        };
      }

      case 'cek_jadwal_shift': {
        const hari = args.hari || getIndonesianDayName();
        const res = await apiRequest('get_jadwal_data');
        if (!res.ok || !res.data) {
          return {
            toolCallId: toolCall.id,
            name,
            result: { error: res.error },
            summary: 'Gagal mengambil jadwal shift',
          };
        }

        const shifts = res.data.shifts || [];
        const jadwalDay = (res.data.jadwal || []).filter((j: any) => j.hari === hari);
        const tugasDay = (res.data.tugas_masak || []).filter((t: any) => t.hari === hari);

        const shiftList = jadwalDay.map((j: any) => {
          const sDef = shifts.find((s: any) => s.id === j.shift_id);
          return {
            staff: j.user_name,
            shift: j.shift_nama || sDef?.nama,
            jam: sDef ? `${sDef.jam_mulai} - ${sDef.jam_selesai}` : 'Jam Operasional',
          };
        });

        const tugasList = tugasDay.map((t: any) => ({
          pic: t.user_name,
          target_jam: t.waktu_target,
          tugas: t.catatan,
        }));

        return {
          toolCallId: toolCall.id,
          name,
          result: { hari, shift_staff: shiftList, tugas_dapur: tugasList },
          summary: `Jadwal ${hari}: ${shiftList.length} staff bertugas & ${tugasList.length} tugas dapur`,
        };
      }

      case 'cek_checklist_operasional': {
        const res = await apiRequest('get_checklist_data', {});
        if (!res.ok || !res.data) {
          return {
            toolCallId: toolCall.id,
            name,
            result: { error: res.error },
            summary: 'Gagal mengambil status checklist',
          };
        }

        const categories = res.data.categories || [];
        const tasks = res.data.tasks || [];
        const logs = res.data.logs || [];

        let filteredTasks = tasks;
        if (args.kategori) {
          const q = args.kategori.toLowerCase();
          const targetCat = categories.find((c: any) => c.nama.toLowerCase().includes(q));
          if (targetCat) {
            filteredTasks = tasks.filter((t: any) => t.kategori_id === targetCat.id);
          }
        }

        const items = filteredTasks.map((t: any) => {
          const log = logs.find((l: any) => l.tugas_id === t.id);
          const cat = categories.find((c: any) => c.id === t.kategori_id);
          return {
            kategori: cat?.nama,
            tugas: t.judul,
            selesai: log ? log.selesai : false,
            petugas: log && log.selesai ? `${log.petugas_nama} (${log.waktu_selesai})` : 'Belum',
          };
        });

        const completed = items.filter((i: any) => i.selesai).length;
        return {
          toolCallId: toolCall.id,
          name,
          result: { total: items.length, selesai: completed, rincian: items },
          summary: `Checklist hari ini: ${completed}/${items.length} selesai (${Math.round((completed / (items.length || 1)) * 100)}%)`,
        };
      }

      default:
        return {
          toolCallId: toolCall.id,
          name,
          result: { message: `Tool ${name} tidak diketahui.` },
          summary: `Tool ${name} tidak ditemukan`,
        };
    }
  } catch (err: any) {
    return {
      toolCallId: toolCall.id,
      name,
      result: { error: err.message },
      summary: `Kesalahan saat menjalankan ${name}`,
    };
  }
}

/**
 * Smart Local AI Engine: Natural Language Intent Parser & Tool Caller
 * Runs 100% offline or when Groq API Key is not yet configured.
 */
export async function executeSmartLocalAssistant(prompt: string): Promise<{
  reply: string;
  toolResults: ToolResult[];
}> {
  const q = prompt.toLowerCase();
  const toolResults: ToolResult[] = [];
  let reply = '';

  // 1. Intent: Cek Omzet / Penjualan
  if (
    q.includes('omzet') ||
    q.includes('penjualan') ||
    q.includes('pendapatan') ||
    q.includes('laba') ||
    q.includes('untung') ||
    q.includes('kasir hari ini')
  ) {
    let periode = 'today';
    if (q.includes('bulan') || q.includes('bulanan')) periode = 'month';
    else if (q.includes('minggu') || q.includes('7 hari')) periode = '7days';
    else if (q.includes('30 hari')) periode = '30days';

    const toolRes = await executeToolCall({
      id: `call-omzet-${Date.now()}`,
      name: 'cek_omzet_penjualan',
      arguments: { periode },
    });
    toolResults.push(toolRes);

    const d = toolRes.result;
    if (d && !d.error) {
      reply = `📊 **Ringkasan Omzet (${periode.toUpperCase()})**:\n\n` +
        `• **Total Omzet**: ${d.total_omzet}\n` +
        `• **Total Struk Lunas**: ${d.total_transaksi}\n` +
        `• **Rata-Rata Transaksi (AOV)**: ${d.rata_rata_transaksi}\n` +
        `• **Metode Pembayaran**:\n` +
        d.metode_pembayaran.map((m: any) => `  - ${m.metode}: ${m.total} (${m.persentase})`).join('\n') +
        `\n• **Catatan Void/Retur**: ${d.void_refund}\n\n` +
        `Ada lagi rincian laporan yang ingin Anda tanyakan?`;
    } else {
      reply = `Maaf, gagal mengambil data omzet: ${d?.error || 'Koneksi database bermasalah.'}`;
    }
    return { reply, toolResults };
  }

  // 2. Intent: Stok Bahan Baku / Menipis
  if (
    q.includes('stok bahan') ||
    q.includes('bahan baku') ||
    q.includes('menipis') ||
    q.includes('habis') ||
    q.includes('gudang') ||
    q.includes('kopi') ||
    q.includes('susu')
  ) {
    const hanyaMenipis = q.includes('menipis') || q.includes('habis') || q.includes('kurang');
    let namaBahan: string | undefined = undefined;
    if (q.includes('kopi')) namaBahan = 'kopi';
    if (q.includes('susu')) namaBahan = 'susu';
    if (q.includes('croissant') || q.includes('roti')) namaBahan = 'croissant';
    if (q.includes('aren') || q.includes('sirup')) namaBahan = 'aren';

    const toolRes = await executeToolCall({
      id: `call-stok-${Date.now()}`,
      name: 'cek_stok_bahan',
      arguments: { nama_bahan: namaBahan, hanya_menipis: hanyaMenipis },
    });
    toolResults.push(toolRes);

    const list = toolRes.result;
    if (Array.isArray(list)) {
      if (list.length === 0) {
        reply = `✅ Tidak ada bahan baku yang ${hanyaMenipis ? 'menipis atau habis' : 'cocok dengan pencarian'}. Semua stok bahan saat ini dalam kondisi aman!`;
      } else {
        reply = `📦 **Laporan Stok Bahan Baku Kafe**:\n\n` +
          list.map((b: any) => {
            const icon = b.status === 'HABIS (MINUS)' ? '🚨' : b.status === 'MENIPIS' ? '⚠️' : '✅';
            return `${icon} **${b.nama}**: **${b.stok_saat_ini}** (Batas Min: ${b.batas_minimum}) — *Status: ${b.status}*`;
          }).join('\n\n') +
          `\n\n💡 *Disarankan segera memesan bahan bertanda peringatan ke supplier agar operasional racikan menu tidak terganggu.*`;
      }
    } else {
      reply = `Gagal memeriksa stok bahan: ${list?.error || 'Kesalahan sistem'}`;
    }
    return { reply, toolResults };
  }

  // 3. Intent: Menu Terlaris (Best Sellers)
  if (
    q.includes('terlaris') ||
    q.includes('best seller') ||
    q.includes('favorit') ||
    q.includes('paling laku') ||
    q.includes('paling laris')
  ) {
    const toolRes = await executeToolCall({
      id: `call-best-${Date.now()}`,
      name: 'cek_menu_terlaris',
      arguments: { periode: 'today', limit: 5 },
    });
    toolResults.push(toolRes);

    const list = toolRes.result;
    if (Array.isArray(list) && list.length > 0) {
      reply = `🥇 **5 Menu Paling Laris (Best Sellers)**:\n\n` +
        list.map((m: any) => `${m.peringkat} **${m.menu}**\n   ↳ Terjual: **${m.porsi_terjual}** • Omzet: ${m.total_omzet}`).join('\n\n') +
        `\n\nIngin tahu sisa stok porsi untuk menu-menu di atas?`;
    } else {
      reply = `Belum ada data transaksi menu terlaris untuk periode ini.`;
    }
    return { reply, toolResults };
  }

  // 4. Intent: Sisa Porsi Menu Tersedia
  if (
    q.includes('porsi') ||
    q.includes('sisa menu') ||
    q.includes('bisa dibuat') ||
    q.includes('stok menu')
  ) {
    let namaMenu: string | undefined = undefined;
    if (q.includes('kopi susu') || q.includes('gula aren')) namaMenu = 'Kopi Susu';
    if (q.includes('matcha')) namaMenu = 'Matcha';
    if (q.includes('croissant')) namaMenu = 'Croissant';
    if (q.includes('aglio')) namaMenu = 'Aglio';

    const toolRes = await executeToolCall({
      id: `call-porsi-${Date.now()}`,
      name: 'cek_stok_menu_porsi',
      arguments: { nama_menu: namaMenu },
    });
    toolResults.push(toolRes);

    const list = toolRes.result;
    if (Array.isArray(list)) {
      reply = `☕ **Estimasi Ketersediaan Porsi Menu (Berdasarkan Resep Bahan Baku)**:\n\n` +
        list.slice(0, 6).map((m: any) => `• **${m.nama}** (${m.harga}): **${m.sisa_porsi_tersedia}** (${m.status})`).join('\n') +
        `\n\n*Catatan: Sisa porsi dihitung otomatis dari bahan baku pembatas di gudang.*`;
    } else {
      reply = `Gagal menghitung ketersediaan porsi menu.`;
    }
    return { reply, toolResults };
  }

  // 5. Intent: Jadwal Shift / Staff Bertugas
  if (
    q.includes('shift') ||
    q.includes('jadwal') ||
    q.includes('siapa yang jaga') ||
    q.includes('petugas') ||
    q.includes('tugas masak') ||
    q.includes('prep dapur')
  ) {
    const hari = getIndonesianDayName();
    const toolRes = await executeToolCall({
      id: `call-jadwal-${Date.now()}`,
      name: 'cek_jadwal_shift',
      arguments: { hari },
    });
    toolResults.push(toolRes);

    const d = toolRes.result;
    if (d && d.shift_staff) {
      reply = `📅 **Jadwal Operasional Hari ${hari}**:\n\n` +
        `**Staff Bertugas Shift Kasir & Bar**:\n` +
        (d.shift_staff.length > 0
          ? d.shift_staff.map((s: any) => `• **${s.staff}** — *${s.shift}* (${s.jam})`).join('\n')
          : `• *Belum ada penugasan shift tercatat untuk hari ${hari}.*`) +
        `\n\n**Tugas Masak / Prep Dapur**:\n` +
        (d.tugas_dapur.length > 0
          ? d.tugas_dapur.map((t: any) => `• **${t.pic}** (Target: ${t.target_jam}): ${t.tugas}`).join('\n')
          : `• *Tidak ada instruksi khusus tugas dapur hari ini.*`);
    } else {
      reply = `Gagal memeriksa jadwal shift.`;
    }
    return { reply, toolResults };
  }

  // 6. Intent: Checklist Operasional Buka/Tutup
  if (
    q.includes('checklist') ||
    q.includes('opening') ||
    q.includes('closing') ||
    q.includes('buka kafe') ||
    q.includes('tutup resto') ||
    q.includes('sanitasi')
  ) {
    const toolRes = await executeToolCall({
      id: `call-chk-${Date.now()}`,
      name: 'cek_checklist_operasional',
      arguments: {},
    });
    toolResults.push(toolRes);

    const d = toolRes.result;
    if (d && d.rincian) {
      reply = `📋 **Status Checklist Operasional Hari Ini**:\n\n` +
        `Progres: **${d.selesai} dari ${d.total} Tugas Selesai** (${Math.round((d.selesai / (d.total || 1)) * 100)}%)\n\n` +
        d.rincian.slice(0, 8).map((t: any) => {
          const icon = t.selesai ? '✅' : '⬜';
          return `${icon} **${t.tugas}**\n   ↳ Petugas: ${t.petugas}`;
        }).join('\n\n') +
        `\n\nSilakan buka tab **Lainnya > Checklist** untuk mencentang tugas yang telah diselesaikan.`;
    } else {
      reply = `Gagal memuat status checklist operasional.`;
    }
    return { reply, toolResults };
  }

  // Default Fallback
  reply = `Halo! Saya adalah **NGASIRAN AI Bot** 🤖 yang terhubung langsung dengan POS outlet kafe Anda.\n\n` +
    `Anda dapat menanyakan hal-hal berikut:\n` +
    `• *"Berapa omzet hari ini?"*\n` +
    `• *"Stok bahan apa yang sudah mau habis?"*\n` +
    `• *"Apa 3 menu terlaris hari ini?"*\n` +
    `• *"Berapa porsi Es Kopi Susu yang bisa dibuat dari sisa bahan?"*\n` +
    `• *"Siapa saja yang bertugas shift hari ini?"*\n` +
    `• *"Apakah checklist buka kafe sudah selesai?"*\n\n` +
    `Ketik pertanyaan Anda di bawah atau klik salah satu tombol saran cepat!`;

  return { reply, toolResults };
}

/**
 * Call Groq Cloud API directly with OpenAI-compatible tool calling
 */
export async function callGroqChatCompletion(
  apiKey: string,
  modelName: string,
  messages: { role: string; content: string; tool_calls?: any[]; tool_call_id?: string; name?: string }[],
  onToolCallStart?: (toolCall: ToolCall) => void
): Promise<{ reply: string; toolResults: ToolResult[] }> {
  const accumulatedToolResults: ToolResult[] = [];
  let currentMessages = [...messages];

  // Maximum 4 loop iterations for sequential tool resolution
  for (let step = 0; step < 4; step++) {
    const body: any = {
      model: modelName || 'llama-3.3-70b-versatile',
      messages: currentMessages,
      tools: GROQ_TOOLS,
      tool_choice: 'auto',
      temperature: 0.3,
      max_tokens: 1024,
    };

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(errJson.error?.message || `Groq API Error: ${res.status} ${res.statusText}`);
    }

    const data = await res.json();
    const choice = data.choices && data.choices[0];
    if (!choice) {
      throw new Error('Groq tidak memberikan respon yang valid.');
    }

    const message = choice.message;

    // If Groq decided to call tools
    if (message.tool_calls && message.tool_calls.length > 0) {
      // Append assistant's message with tool_calls to conversation history
      currentMessages.push(message);

      for (const tc of message.tool_calls) {
        let parsedArgs = {};
        try {
          parsedArgs = JSON.parse(tc.function.arguments || '{}');
        } catch {
          parsedArgs = {};
        }

        const toolCallObj: ToolCall = {
          id: tc.id,
          name: tc.function.name,
          arguments: parsedArgs,
        };

        if (onToolCallStart) {
          onToolCallStart(toolCallObj);
        }

        const toolRes = await executeToolCall(toolCallObj);
        accumulatedToolResults.push(toolRes);

        // Append tool result message
        currentMessages.push({
          role: 'tool',
          tool_call_id: tc.id,
          name: tc.function.name,
          content: JSON.stringify(toolRes.result),
        });
      }
      // Continue next turn in the loop so Groq can generate the natural language summary
      continue;
    }

    // Assistant provided final content
    return {
      reply: message.content || '',
      toolResults: accumulatedToolResults,
    };
  }

  return {
    reply: 'Maaf, proses tool calling melebihi batas iterasi.',
    toolResults: accumulatedToolResults,
  };
}
