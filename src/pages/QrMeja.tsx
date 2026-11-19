/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * QR Meja Generator & Printable Tent Cards (Phase 2)
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  QrCode,
  Printer,
  Copy,
  ExternalLink,
  Check,
  Sparkles,
  Settings,
  Plus,
  Minus,
  ArrowLeft,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Pengaturan } from '../types';
import { Button } from '../components/common/Button';

interface TableQrData {
  tableNumber: string;
  url: string;
  qrDataUrl: string;
}

export const QrMeja: React.FC = () => {
  const navigate = useNavigate();
  const { tenant } = useAuth();
  const [tableCount, setTableCount] = useState<number>(10);
  const [tableQrs, setTableQrs] = useState<TableQrData[]>([]);
  const [settings, setSettings] = useState<Pengaturan>({
    nama_usaha: 'Kopi & Cerita Kemang',
    alamat: 'Jl. Kemang Raya No. 42B',
    telepon: '0812-3456-7890',
    pajak_persen: 10,
    pajak_aktif: true,
    header_struk: '',
    footer_struk: '',
    ukuran_kertas: '58mm',
    ukuran_font_nama: 'sedang',
    ukuran_font_isi: 'sedang',
    pin_configured: true,
    jumlah_meja: 10,
  });

  const [copiedTable, setCopiedTable] = useState<string | null>(null);

  useEffect(() => {
    async function loadSettings() {
      const res = await apiRequest('get_pengaturan');
      if (res.ok && res.data?.settings) {
        setSettings(res.data.settings);
        if (res.data.settings.jumlah_meja) {
          setTableCount(res.data.settings.jumlah_meja);
        }
      }
    }
    loadSettings();
  }, []);

  // Generate QR codes for all tables
  useEffect(() => {
    async function generateQrs() {
      const origin = window.location.origin;
      const tenantCode = tenant?.code || 'NGASIR-KOP1';
      const items: TableQrData[] = [];

      for (let i = 1; i <= tableCount; i++) {
        const tableNum = String(i).padStart(2, '0');
        const url = `${origin}/order?t=${tenantCode}&meja=${tableNum}`;
        try {
          const qrDataUrl = await QRCode.toDataURL(url, {
            width: 320,
            margin: 1,
            color: {
              dark: '#111111',
              light: '#FFFFFF',
            },
          });
          items.push({
            tableNumber: tableNum,
            url,
            qrDataUrl,
          });
        } catch (err) {
          console.error('Failed to generate QR for table', i, err);
        }
      }
      setTableQrs(items);
    }

    generateQrs();
  }, [tableCount, tenant?.code]);

  const handleUpdateTableCount = async (count: number) => {
    const valid = Math.max(1, Math.min(50, count));
    setTableCount(valid);
    await apiRequest('update_pengaturan', {
      settings: { ...settings, jumlah_meja: valid },
    });
  };

  const handleCopyLink = (tableNum: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedTable(tableNum);
    setTimeout(() => setCopiedTable(null), 2000);
  };

  const handlePrintAll = () => {
    window.print();
  };

  return (
    <div className="flex-1 max-w-6xl mx-auto w-full p-3 sm:p-4 lg:p-6 flex flex-col gap-5">
      {/* Header & Print Control (Hidden when printing) */}
      <div className="print:hidden page-sticky-header flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-[8px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/lainnya')}
            className="w-10 h-10 bg-white hover:bg-[#FFE600] rounded-[6px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center text-[#111111] cursor-pointer transition-colors shrink-0"
            title="Kembali ke Lainnya"
          >
            <ArrowLeft size={20} strokeWidth={2.8} />
          </button>
          <div>
            <h2 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight text-[#111111] flex items-center gap-2">
              <QrCode size={26} strokeWidth={2.5} />
              <span>Generator QR Code Meja</span>
            </h2>
            <p className="text-xs font-medium text-neutral-600 mt-0.5">
              Cetak kartu meja berdesain Neo-Brutalist untuk pemesanan mandiri oleh pelanggan.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Table Count Stepper */}
          <div className="flex items-center gap-2 bg-[#FFFDF5] px-3 py-1.5 rounded-[6px] border-[1.5px] border-[#111111]">
            <span className="text-xs font-black uppercase font-display">Jumlah Meja:</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleUpdateTableCount(tableCount - 1)}
                className="w-7 h-7 bg-white rounded border border-[#111111] font-black flex items-center justify-center cursor-pointer hover:bg-neutral-100"
              >
                <Minus size={14} />
              </button>
              <span className="font-mono-code font-black text-sm min-w-[24px] text-center">
                {tableCount}
              </span>
              <button
                type="button"
                onClick={() => handleUpdateTableCount(tableCount + 1)}
                className="w-7 h-7 bg-[#FFE600] rounded border border-[#111111] font-black flex items-center justify-center cursor-pointer hover:bg-[#FDD800]"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handlePrintAll}
            leftIcon={<Printer size={16} strokeWidth={2.5} />}
            className="font-black"
          >
            Cetak Semua QR Meja
          </Button>
        </div>
      </div>

      {/* Info Banner (Hidden in print) */}
      <div className="print:hidden bg-[#FFFDF5] border-[2px] border-[#111111] p-3 rounded-[6px] text-xs flex items-center justify-between gap-3">
        <p className="text-neutral-700">
          💡 Pelanggan cukup memindai kode QR di meja mereka tanpa perlu mengunduh aplikasi atau login.
          Pesanan akan otomatis masuk ke daftar kasir dengan tanda <strong>"Dari QR - Meja X"</strong>.
        </p>
        <span className="font-mono-code font-bold bg-[#2563EB] text-white px-2 py-0.5 rounded text-[11px] whitespace-nowrap">
          Kode Tenant: {tenant?.code}
        </span>
      </div>

      {/* Grid of Printable Table Tent Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 print:grid-cols-2 print:gap-4 print:p-0">
        {tableQrs.map((item) => (
          <div
            key={item.tableNumber}
            className="bg-white rounded-[10px] border-[3px] border-[#111111] p-5 shadow-[4px_4px_0_#111111] print:shadow-none print:border-[2.5px] flex flex-col items-center text-center relative overflow-hidden select-none"
          >
            {/* Card Header */}
            <div className="w-full flex items-center justify-between border-b-[2px] border-[#111111] pb-2 mb-3">
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 bg-[#FFE600] rounded border border-[#111111] font-display font-black text-xs flex items-center justify-center">
                  NG!
                </div>
                <span className="font-display font-black text-xs uppercase tracking-tight text-[#111111]">
                  {settings.nama_usaha || 'NGASIRAN'}
                </span>
              </div>
              <span className="text-[10px] font-mono-code font-bold text-neutral-500">
                SELF ORDER
              </span>
            </div>

            {/* Table Badge */}
            <div className="my-1">
              <span className="font-display font-black text-2xl uppercase tracking-wider bg-[#FFE600] text-[#111111] px-5 py-1.5 rounded-full border-[2.5px] border-[#111111] shadow-[2.5px_2.5px_0_#111111] inline-block">
                MEJA {item.tableNumber}
              </span>
            </div>

            <p className="font-display font-extrabold text-xs uppercase tracking-wide text-[#111111] mt-3">
              SCAN UNTUK PESAN & LIHAT MENU
            </p>

            {/* High-Res QR Code Image */}
            <div className="p-3 bg-white rounded-[8px] border-[2px] border-[#111111] shadow-[3px_3px_0_#111111] my-3">
              <img
                src={item.qrDataUrl}
                alt={`QR Code Meja ${item.tableNumber}`}
                className="w-44 h-44 object-contain"
              />
            </div>

            <p className="text-[11px] font-medium text-neutral-600 max-w-[220px]">
              Buka kamera HP Anda, arahkan ke QR, dan pilih menu favorit Anda langsung dari meja.
            </p>

            {/* Card Footer (Website URL + Powered By) */}
            <div className="w-full pt-2.5 mt-3 border-t-[1.5px] border-dashed border-[#111111] flex items-center justify-between text-[10px] font-mono-code text-neutral-500">
              <span className="truncate max-w-[150px]">{tenant?.code}</span>
              <span className="font-bold text-[#111111]">NGASIRAN POS</span>
            </div>

            {/* Interactive Actions for POS Staff (Hidden when printing) */}
            <div className="print:hidden w-full pt-3 mt-2 border-t border-neutral-100 flex gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() => handleCopyLink(item.tableNumber, item.url)}
                leftIcon={copiedTable === item.tableNumber ? <Check size={13} /> : <Copy size={13} />}
              >
                {copiedTable === item.tableNumber ? 'Tersalin!' : 'Salin Link'}
              </Button>

              <Button
                type="button"
                variant="cobalt"
                size="sm"
                onClick={() => window.open(item.url, '_blank')}
                leftIcon={<ExternalLink size={13} />}
              >
                Buka
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
