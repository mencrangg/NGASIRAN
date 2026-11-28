/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Stok Screen (Phase 2 Roadmap Preview)
 */

import React from 'react';
import { Boxes, Sparkles, QrCode, ArrowRight } from 'lucide-react';
import { Button } from '../components/common/Button';
import { useNavigate } from 'react-router-dom';

export const StokPlaceholder: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="flex-1 max-w-3xl mx-auto w-full p-4 sm:p-6 flex flex-col justify-center items-center text-center">
      <div className="bg-white rounded-[10px] border-[2px] border-[#121212] shadow-[1px_2px_0_#121212] p-6 sm:p-8 max-w-lg w-full flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-[12px] bg-[#FFEA00] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] flex items-center justify-center text-[#121212]">
          <Boxes size={32} strokeWidth={2.5} />
        </div>

        <div>
          <span className="font-display font-extrabold text-[10px] uppercase bg-[#2563EB] text-white px-2 py-0.5 rounded-full border border-[#121212]">
            Fitur Tambahan
          </span>
          <h2 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight text-[#121212] mt-2">
            Manajemen Stok & Komposisi
          </h2>
          <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
            Modul ini menghitung stok menu otomatis dari <strong>Stok Bahan</strong> berdasarkan resep komposisi, peringatan stok menipis, pengembalian stok saat void/refund, serta pemesanan <strong>QR Customer Meja</strong>.
          </p>
        </div>

        <div className="w-full bg-[#FFF8E7] p-3.5 rounded-[10px] border-[1.5px] border-[#121212] text-left text-xs space-y-2">
          <p className="font-bold text-[#121212] uppercase flex items-center gap-1.5">
            <Sparkles size={14} className="text-[#2563EB]" />
            <span>Fitur Yang Akan Aktif:</span>
          </p>
          <ul className="list-disc list-inside text-neutral-700 space-y-1 pl-1">
            <li>Stok Bahan & Stok Menu terpisah</li>
            <li>Perhitungan otomatis via Komposisi Resep</li>
            <li>Stok berkurang saat pesanan disimpan (Simpan / Bayar)</li>
            <li>Halaman publik QR Customer Meja</li>
          </ul>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={() => navigate('/')}
          className="font-black"
          rightIcon={<ArrowRight size={16} />}
        >
          Kembali Ke Kasir POS
        </Button>
      </div>
    </div>
  );
};
