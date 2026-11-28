/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Payment Modal & Checkout Drawer
 */

import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Banknote, QrCode, ArrowRightLeft, Percent, Check } from 'lucide-react';
import { Order, PaymentMethod, Pembayaran, Pengaturan } from '../types';
import { formatRupiah, parseRupiahInput } from '../lib/currency';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';
import { Keypad } from '../components/common/Keypad';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  settings: Pengaturan;
  onConfirmPayment: (pembayaran: Pembayaran) => Promise<void>;
  isProcessing?: boolean;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  order,
  settings,
  onConfirmPayment,
  isProcessing = false,
}) => {
  const [method, setMethod] = useState<PaymentMethod>('tunai');
  const [discountType, setDiscountType] = useState<'nominal' | 'percent'>('nominal');
  const [discountValue, setDiscountValue] = useState<string>('0');
  const [taxEnabled, setTaxEnabled] = useState<boolean>(settings.pajak_aktif);
  const [amountReceivedInput, setAmountReceivedInput] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    if (isOpen && order) {
      setMethod('tunai');
      setDiscountType('nominal');
      setDiscountValue('0');
      setTaxEnabled(settings.pajak_aktif);
      setErrorMessage('');
      setAmountReceivedInput('');
    }
  }, [isOpen, order, settings]);

  if (!order) return null;

  const subtotal = order.subtotal;

  // Calculate discount
  const parsedDiscount = parseRupiahInput(discountValue);
  let discountNominal = 0;
  if (discountType === 'nominal') {
    discountNominal = Math.min(parsedDiscount, subtotal);
  } else {
    const pct = Math.min(parsedDiscount, 100);
    discountNominal = Math.round((subtotal * pct) / 100);
  }

  // Calculate tax
  const taxPercent = taxEnabled ? settings.pajak_persen : 0;
  const taxableAmount = Math.max(0, subtotal - discountNominal);
  const taxNominal = taxEnabled ? Math.round((taxableAmount * taxPercent) / 100) : 0;

  // Final Total
  const finalTotal = taxableAmount + taxNominal;

  // Cash received & change
  const numericReceived = parseRupiahInput(amountReceivedInput);
  const effectiveReceived = method === 'tunai' ? numericReceived : finalTotal;
  const change = Math.max(0, effectiveReceived - finalTotal);
  const isSufficient = effectiveReceived >= finalTotal;

  const handleExactAmount = () => {
    setAmountReceivedInput(String(finalTotal));
  };

  const handleSubmit = async () => {
    if (method === 'tunai' && !isSufficient) {
      setErrorMessage(
        `Uang diterima masih kurang ${formatRupiah(finalTotal - effectiveReceived)}!`
      );
      return;
    }

    setErrorMessage('');

    const paymentRecord: Pembayaran = {
      id: `pay-${Date.now()}`,
      order_id: order.id,
      metode: method,
      subtotal,
      pajak_persen: taxPercent,
      pajak_nominal: taxNominal,
      diskon_nominal: discountNominal,
      total_bayar: finalTotal,
      uang_diterima: effectiveReceived,
      kembalian: change,
      waktu_bayar: new Date().toISOString(),
      kasir_nama: order.kasir_nama || 'Kasir',
    };

    try {
      await onConfirmPayment(paymentRecord);
      // Trigger festive celebration
      try {
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.7 },
        });
      } catch {
        // ignore confetti errors
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Pembayaran gagal diproses');
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Pembayaran Transaksi"
      subtitle={`No. Struk: ${order.nomor_struk} • ${order.tipe === 'dine_in' ? `Meja ${order.nomor_meja || '-'}` : 'Take Away'}`}
      maxWidth="lg"
      footer={(
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="flex-1"
            disabled={isProcessing}
          >
            Batal
          </Button>

          <Button
            type="button"
            variant="primary"
            onClick={handleSubmit}
            className="flex-2 font-black text-base"
            disabled={isProcessing || (method === 'tunai' && !isSufficient)}
          >
            {isProcessing ? 'Memproses...' : 'Konfirmasi & Bayar'}
          </Button>
        </>
      )}
    >
      <div className="checkout-body flex flex-col gap-4">
        {/* Payment Method Selector */}
        <div>
          <label className="font-display text-xs font-black uppercase tracking-wider text-[#121212] block mb-1.5">
            Metode Pembayaran
          </label>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              aria-pressed={method === 'tunai'}
              onClick={() => {
                setMethod('tunai');
                setAmountReceivedInput('');
              }}
              className={`h-12 rounded-[10px] border-[2px] border-[#121212] font-display text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                method === 'tunai'
                  ? 'bg-[#FFEA00] text-[#121212] shadow-[1px_1px_0_#121212] translate-x-[1px] translate-y-[1px]'
                  : 'bg-white text-[#121212] hover:bg-neutral-100 shadow-[1px_1px_0_#121212]'
              }`}
            >
              <Banknote size={17} strokeWidth={2.5} />
              <span>Tunai</span>
            </button>

            <button
              type="button"
              aria-pressed={method === 'qris'}
              onClick={() => setMethod('qris')}
              className={`h-12 rounded-[10px] border-[2px] border-[#121212] font-display text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                method === 'qris'
                  ? 'bg-[#2563EB] text-white shadow-[1px_1px_0_#121212] translate-x-[1px] translate-y-[1px]'
                  : 'bg-white text-[#121212] hover:bg-neutral-100 shadow-[1px_1px_0_#121212]'
              }`}
            >
              <QrCode size={17} strokeWidth={2.5} />
              <span>QRIS</span>
            </button>

            <button
              type="button"
              aria-pressed={method === 'transfer'}
              onClick={() => setMethod('transfer')}
              className={`h-12 rounded-[10px] border-[2px] border-[#121212] font-display text-xs font-extrabold uppercase tracking-wide flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                method === 'transfer'
                  ? 'bg-[#2563EB] text-white shadow-[1px_1px_0_#121212] translate-x-[1px] translate-y-[1px]'
                  : 'bg-white text-[#121212] hover:bg-neutral-100 shadow-[1px_1px_0_#121212]'
              }`}
            >
              <ArrowRightLeft size={17} strokeWidth={2.5} />
              <span>Transfer</span>
            </button>
          </div>
        </div>

        {/* Adjustments: Diskon & Pajak Switch */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-white rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212]">
          {/* Discount Toggle & Input */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="font-display text-[11px] font-bold uppercase tracking-wider text-neutral-700">
                Diskon
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setDiscountType('nominal')}
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded border ${
                    discountType === 'nominal'
                      ? 'bg-[#121212] text-[#FFEA00] border-[#121212]'
                      : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                  }`}
                >
                  Rp
                </button>
                <button
                  type="button"
                  onClick={() => setDiscountType('percent')}
                  className={`px-1.5 py-0.5 text-[10px] font-bold rounded border ${
                    discountType === 'percent'
                      ? 'bg-[#121212] text-[#FFEA00] border-[#121212]'
                      : 'bg-neutral-100 text-neutral-600 border-neutral-300'
                  }`}
                >
                  %
                </button>
              </div>
            </div>
            <input
              type="text"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder={discountType === 'nominal' ? 'Nominal Rp' : 'Persen (cth: 10)'}
              className="w-full h-9 px-2 text-xs font-bold bg-[#FFF8E7] rounded-[5px] border-[1.5px] border-[#121212] outline-none focus:bg-[#FEF9C3]"
            />
          </div>

          {/* Tax Switch */}
          <div className="flex flex-col justify-between">
            <span className="font-display text-[11px] font-bold uppercase tracking-wider text-neutral-700">
              Pajak Restoran
            </span>
            <button
              type="button"
              onClick={() => setTaxEnabled(!taxEnabled)}
              className={`h-9 px-3 rounded-[5px] border-[1.5px] border-[#121212] font-display text-xs font-bold uppercase tracking-wider flex items-center justify-between cursor-pointer transition-all ${
                taxEnabled
                  ? 'bg-[#A3E635] text-[#121212] shadow-[1px_1px_0_#121212]'
                  : 'bg-neutral-200 text-neutral-500'
              }`}
            >
              <span>{settings.pajak_persen}% Aktif</span>
              {taxEnabled && <Check size={16} strokeWidth={3} />}
            </button>
          </div>
        </div>

        {/* Amount Breakdown Summary */}
        <div className="bg-[#FFF8E7] border-[2.5px] border-[#121212] rounded-[12px] p-3 shadow-[1px_1px_0_#121212] space-y-1.5 text-xs font-medium">
          <div className="flex justify-between">
            <span className="text-neutral-600">Subtotal</span>
            <span className="font-bold">{formatRupiah(subtotal)}</span>
          </div>

          {discountNominal > 0 && (
            <div className="flex justify-between text-[#FF5C8A] font-bold">
              <span>Diskon</span>
              <span>-{formatRupiah(discountNominal)}</span>
            </div>
          )}

          {taxNominal > 0 && (
            <div className="flex justify-between text-neutral-600">
              <span>Pajak Resto ({taxPercent}%)</span>
              <span className="font-bold">{formatRupiah(taxNominal)}</span>
            </div>
          )}

          <div className="border-t-[2px] border-double border-[#121212] pt-2 flex items-baseline justify-between">
            <span className="font-display font-black text-sm uppercase tracking-wider">
              TOTAL TAGIHAN
            </span>
            <span className="font-display font-black text-2xl text-[#121212] tabular-nums">
              {formatRupiah(finalTotal)}
            </span>
          </div>
        </div>

        {/* Tunai Specific: Amount Received & Keypad */}
        {method === 'tunai' ? (
          <div className="space-y-3">
            <div className="bg-white border-[2.5px] border-[#121212] rounded-[12px] p-3 shadow-[1px_1px_0_#121212]">
              <div className="flex items-center justify-between mb-1">
                <span className="font-display text-xs font-black uppercase tracking-wider text-neutral-700">
                  Uang Diterima Dari Pelanggan:
                </span>
                <span className="font-display font-black text-lg text-[#121212] tabular-nums">
                  {formatRupiah(numericReceived)}
                </span>
              </div>

              {/* Change Display */}
              <div className="border-t-[1.5px] border-neutral-200 pt-2 flex items-baseline justify-between">
                <span className="font-display text-xs font-black uppercase tracking-wider text-neutral-600">
                  Kembalian:
                </span>
                <span
                  className={`font-display font-black text-xl tabular-nums ${
                    isSufficient ? 'text-[#2563EB]' : 'text-neutral-400'
                  }`}
                >
                  {formatRupiah(change)}
                </span>
              </div>
            </div>

            {/* Tactile Keypad */}
            <Keypad
              value={amountReceivedInput}
              onChange={(val) => setAmountReceivedInput(val)}
              onExactAmount={handleExactAmount}
              exactAmountLabel="Uang Pas"
              totalAmount={finalTotal}
              presets={[
                finalTotal,
                Math.ceil(finalTotal / 50000) * 50000,
                Math.ceil(finalTotal / 100000) * 100000,
              ].filter((v, idx, arr) => arr.indexOf(v) === idx && v >= finalTotal)}
            />
          </div>
        ) : (
          <div className="bg-white border-[2.5px] border-[#121212] rounded-[12px] p-5 text-center shadow-[1px_1px_0_#121212] space-y-3">
            {method === 'qris' ? (
              <>
                <div className="w-36 h-36 mx-auto bg-neutral-100 border-[2px] border-[#121212] rounded-[10px] flex flex-col items-center justify-center p-2 shadow-[1px_1px_0_#121212]">
                  <QrCode size={90} className="text-[#121212]" />
                  <span className="font-mono-code text-[10px] font-bold mt-1">
                    QRIS STATIS / DINAMIS
                  </span>
                </div>
                <p className="text-xs font-bold text-neutral-700">
                  Tunjukkan kode QR kepada pelanggan. Pastikan notifikasi dana masuk telah diterima di aplikasi merchant.
                </p>
              </>
            ) : (
              <div className="text-left space-y-2 text-xs">
                <p className="font-display font-bold text-sm uppercase">Rekening Bank Cafe:</p>
                <div className="p-2.5 bg-neutral-100 rounded border border-[#121212] font-mono-code">
                  <p className="font-bold">BCA: 8720-192-881</p>
                  <p className="text-neutral-600">a.n. Kopi & Cerita Kemang</p>
                </div>
                <p className="text-neutral-600 text-[11px]">
                  Cek mutasi perbankan sebelum menyelesaikan transaksi.
                </p>
              </div>
            )}
          </div>
        )}

        {errorMessage && (
          <div className="p-2.5 bg-red-50 border-[2px] border-[#BA1A1A] rounded-[10px] text-xs font-bold text-[#BA1A1A]">
            ⚠️ {errorMessage}
          </div>
        )}
      </div>
    </Modal>
  );
};
