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
      <div className="bg-white rounded-[10px] border-[3px] border-[#111111] shadow-[6px_6px_0_#111111] p-6 sm:p-8 max-w-lg w-full flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-[8px] bg-[#FFE600] border-[2.5px] border-[#111111] shadow-[3px_3px_0_#111111] flex items-center justify-center text-[#111111]">
          <Boxes size={32} strokeWidth={2.5} />
        </div>

        <div>
          <span className="font-display font-extrabold text-[10px] uppercase bg-[#2563EB] text-white px-2 py-0.5 rounded-full border border-[#111111]">
            Dipersiapkan Untuk Fase 2
          </span>
          <h2 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight text-[#111111] mt-2">
            Manajemen Stok & Komposisi
          </h2>
          <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">
            Pada Fase 2, modul ini akan menghitung stok menu otomatis dari <strong>Stok Bahan</strong> berdasarkan resep komposisi, peringatan stok menipis, pengembalian stok saat void/refund, serta pemesanan <strong>QR Customer Meja</strong>.
          </p>
        </div>

        <div className="w-full bg-[#FFFDF5] p-3.5 rounded-[6px] border-[1.5px] border-[#111111] text-left text-xs space-y-2">
          <p className="font-bold text-[#111111] uppercase flex items-center gap-1.5">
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
