/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Order Docket (Cart / Receipt Ticket)
 * Features paper receipt styling, 3px dashed edge, indented notes, double rule totals block,
 * and dual action buttons: "Simpan" and "Simpan & Bayar".
 */

import React, { useState } from 'react';
import { ShoppingBag, Trash2, Edit3, Utensils, ShoppingBag as BagIcon } from 'lucide-react';
import { CartItem, OrderType } from '../../types';
import { formatRupiah } from '../../lib/currency';
import { Button } from './Button';
import { Stepper } from './Stepper';

export interface DocketProps {
  items: CartItem[];
  orderType: OrderType;
  tableNumber: string;
  customerName: string;
  onOrderTypeChange: (type: OrderType) => void;
  onTableNumberChange: (table: string) => void;
  onCustomerNameChange: (name: string) => void;
  onUpdateQty: (menuId: string, qty: number) => void;
  onUpdateNote: (menuId: string, note: string) => void;
  onRemoveItem: (menuId: string) => void;
  onClearCart: () => void;
  onSaveOrder: () => void; // "Simpan" -> BELUM DIBAYAR
  onSaveAndPay: () => void; // "Simpan & Bayar" -> Payment Modal
  taxPercent: number;
  isTaxActive: boolean;
  isSaving?: boolean;
  isEditingOrder?: boolean;
}

export const Docket: React.FC<DocketProps> = ({
  items,
  orderType,
  tableNumber,
  customerName,
  onOrderTypeChange,
  onTableNumberChange,
  onCustomerNameChange,
  onUpdateQty,
  onUpdateNote,
  onRemoveItem,
  onClearCart,
  onSaveOrder,
  onSaveAndPay,
  taxPercent,
  isTaxActive,
  isSaving = false,
  isEditingOrder = false,
}) => {
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [tempNote, setTempNote] = useState<string>('');

  const subtotal = items.reduce((sum, item) => sum + item.menu.harga * item.qty, 0);
  const taxAmount = isTaxActive ? Math.round((subtotal * taxPercent) / 100) : 0;
  const grandTotal = subtotal + taxAmount;
  const totalItemCount = items.reduce((sum, item) => sum + item.qty, 0);

  const startEditNote = (menuId: string, currentNote: string) => {
    setEditingNoteId(menuId);
    setTempNote(currentNote);
  };

  const saveNote = (menuId: string) => {
    onUpdateNote(menuId, tempNote);
    setEditingNoteId(null);
  };

  return (
    <div className="flex flex-col h-full bg-[#FFFDF8] border-[2px] border-[#121212] shadow-[1px_2px_0_#121212] rounded-[12px] overflow-hidden select-none">
      {/* Docket Header */}
      <div className="bg-[#FFEA00] px-4 py-3 border-b-[2.5px] border-[#121212] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingBag size={20} className="text-[#121212]" strokeWidth={2.5} />
          <h2 className="font-display font-black text-sm tracking-wide uppercase text-[#121212]">
            DOKET PESANAN
          </h2>
          <span className="font-mono-code text-xs font-black bg-[#121212] text-[#FFEA00] px-2 py-0.5 rounded-full border border-[#121212]">
            {totalItemCount} ITEM
          </span>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="text-xs font-bold text-[#121212] hover:text-[#FF5C8A] uppercase tracking-wider underline cursor-pointer"
          >
            Kosongkan
          </button>
        )}
      </div>

      {/* Order Context: Dine In vs Take Away & Table / Customer */}
      <div className="p-3 bg-white border-b-[2px] border-[#121212] flex flex-col gap-2.5">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onOrderTypeChange('dine_in')}
            className={`h-10 rounded-[10px] border-[2px] border-[#121212] font-display text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              orderType === 'dine_in'
                ? 'bg-[#2563EB] text-white shadow-[1px_1px_0_#121212] translate-x-[1px] translate-y-[1px]'
                : 'bg-white text-[#121212] hover:bg-neutral-100 shadow-[1px_1px_0_#121212]'
            }`}
          >
            <Utensils size={14} strokeWidth={2.5} />
            <span>Dine In</span>
          </button>

          <button
            type="button"
            onClick={() => onOrderTypeChange('take_away')}
            className={`h-10 rounded-[10px] border-[2px] border-[#121212] font-display text-xs font-extrabold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              orderType === 'take_away'
                ? 'bg-[#2563EB] text-white shadow-[1px_1px_0_#121212] translate-x-[1px] translate-y-[1px]'
                : 'bg-white text-[#121212] hover:bg-neutral-100 shadow-[1px_1px_0_#121212]'
            }`}
          >
            <BagIcon size={14} strokeWidth={2.5} />
            <span>Take Away</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {orderType === 'dine_in' ? (
            <div>
              <label className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-600 block mb-0.5">
                Nomor Meja
              </label>
              <input
                type="text"
                placeholder="Misal: 04"
                value={tableNumber}
                onChange={(e) => onTableNumberChange(e.target.value)}
                className="w-full h-9 px-2.5 bg-white text-[#121212] text-xs font-bold rounded-[5px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none focus:bg-[#FEF9C3]"
              />
            </div>
          ) : (
            <div>
              <label className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-600 block mb-0.5">
                Jenis Order
              </label>
              <div className="h-9 px-2.5 bg-neutral-100 text-[#121212] text-xs font-bold rounded-[5px] border-[2px] border-[#121212] flex items-center">
                Bungkus / Antar
              </div>
            </div>
          )}

          <div>
            <label className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-600 block mb-0.5">
              Nama Pelanggan
            </label>
            <input
              type="text"
              placeholder="Misal: Kak Rian"
              value={customerName}
              onChange={(e) => onCustomerNameChange(e.target.value)}
              className="w-full h-9 px-2.5 bg-white text-[#121212] text-xs font-medium rounded-[5px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none focus:bg-[#FEF9C3]"
            />
          </div>
        </div>
      </div>

      {/* Cart Items List */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-2.5">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-neutral-400">
            <ShoppingBag size={40} strokeWidth={1.5} className="mb-2 text-neutral-300" />
            <p className="font-display font-bold text-sm uppercase text-neutral-500">
              Keranjang Masih Kosong
            </p>
            <p className="text-xs text-neutral-400 mt-1 max-w-[200px]">
              Ketuk menu di sebelah kiri untuk menambahkan pesanan.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.menu.id}
              className="p-2.5 bg-white rounded-[10px] border-[1.5px] border-[#121212] shadow-[1px_1px_0_#121212] flex flex-col gap-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-base">{item.menu.gambar || '🍽️'}</span>
                    <h4 className="font-display font-bold text-xs text-[#121212] leading-tight">
                      {item.menu.nama}
                    </h4>
                  </div>
                  <p className="font-mono-code text-[11px] font-bold text-neutral-600 mt-0.5">
                    {formatRupiah(item.menu.harga)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.menu.id)}
                  className="text-neutral-400 hover:text-[#FF5C8A] p-1 cursor-pointer transition-colors"
                  aria-label="Hapus item"
                >
                  <Trash2 size={15} />
                </button>
              </div>

              {/* Note Display or Edit */}
              {editingNoteId === item.menu.id ? (
                <div className="flex gap-1.5 mt-1">
                  <input
                    type="text"
                    value={tempNote}
                    onChange={(e) => setTempNote(e.target.value)}
                    placeholder="Catatan (cth: es sedikit)"
                    className="flex-1 h-7 px-2 text-[11px] bg-[#FEF9C3] rounded border border-[#121212] outline-none"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => saveNote(item.menu.id)}
                    className="px-2 h-7 bg-[#121212] text-white text-[10px] font-bold uppercase rounded cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-between text-[11px] text-neutral-600">
                  <button
                    type="button"
                    onClick={() => startEditNote(item.menu.id, item.catatan || '')}
                    className="flex items-center gap-1 text-neutral-500 hover:text-[#121212] cursor-pointer"
                  >
                    <Edit3 size={11} />
                    <span className="italic">
                      {item.catatan ? `↳ ${item.catatan}` : '+ Tambah catatan'}
                    </span>
                  </button>
                </div>
              )}

              {/* Stepper & Line Subtotal */}
              <div className="flex items-center justify-between pt-1 border-t border-neutral-100">
                <Stepper
                  size="sm"
                  value={item.qty}
                  min={1}
                  onChange={(qty) => onUpdateQty(item.menu.id, qty)}
                />
                <span className="font-display font-black text-xs text-[#121212] tabular-nums">
                  {formatRupiah(item.menu.harga * item.qty)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Serrated / Dashed Border Accent */}
      <div className="w-full border-b-[3px] border-dashed border-[#121212] my-1" />

      {/* Totals Block */}
      <div className="p-3 bg-white flex flex-col gap-1.5 text-xs">
        <div className="flex items-center justify-between text-neutral-600 font-medium">
          <span>Subtotal</span>
          <span className="font-bold text-[#121212]">{formatRupiah(subtotal)}</span>
        </div>

        {isTaxActive && (
          <div className="flex items-center justify-between text-neutral-600 font-medium">
            <span>Pajak Resto ({taxPercent}%)</span>
            <span className="font-bold text-[#121212]">{formatRupiah(taxAmount)}</span>
          </div>
        )}

        {/* Double rule separator */}
        <div className="w-full border-b-[2px] border-[#121212] border-double my-1" />

        <div className="flex items-baseline justify-between">
          <span className="font-display font-black text-sm uppercase tracking-wide text-[#121212]">
            TOTAL AKHIR
          </span>
          <span className="font-display font-black text-2xl text-[#121212] tabular-nums tracking-tight">
            {formatRupiah(grandTotal)}
          </span>
        </div>
      </div>

      {/* Dual Cashier Action Buttons */}
      <div className="grid grid-cols-2 gap-2 p-3 bg-[#FFF8E7] border-t-[2.5px] border-[#121212]">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          fullWidth
          disabled={items.length === 0 || isSaving}
          onClick={onSaveOrder}
          className="min-w-0 px-2 text-[10px]"
        >
          {isSaving ? 'Menyimpan...' : isEditingOrder ? 'Simpan' : 'Belum Bayar'}
        </Button>
        <Button
          type="button"
          variant="primary"
          size="sm"
          fullWidth
          disabled={items.length === 0 || isSaving}
          onClick={onSaveAndPay}
          className="min-w-0 px-2 text-[10px] bg-[#FFEA00] text-[#121212] hover:bg-[#FDD800]"
        >
          {isSaving ? 'Menyimpan...' : isEditingOrder ? 'Simpan & Bayar' : 'Bayar'}
        </Button>
      </div>
    </div>
  );
};
