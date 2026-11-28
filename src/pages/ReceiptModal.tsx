/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Receipt Modal with Bluetooth Thermal Print & PDF / System Print Fallback
 */

import React, { useState } from 'react';
import { Printer, CheckCircle2, Share2, Bluetooth, AlertCircle } from 'lucide-react';
import { Order, Pengaturan } from '../types';
import { formatDateTime, formatRupiah } from '../lib/currency';
import { bluetoothPrinter } from '../lib/bluetoothPrinter';
import { Modal } from '../components/common/Modal';
import { Button } from '../components/common/Button';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  settings: Pengaturan;
  isKitchenTicket?: boolean;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  order,
  settings,
  isKitchenTicket = false,
}) => {
  const [printStatus, setPrintStatus] = useState<string>('');
  const [isPrinting, setIsPrinting] = useState<boolean>(false);
  const [bluetoothError, setBluetoothError] = useState<string>('');

  if (!order) return null;

  const businessFontClass = settings.ukuran_font_nama === 'kecil' ? 'text-sm' : settings.ukuran_font_nama === 'besar' ? 'text-xl' : 'text-base';
  const receiptBodyFontClass = settings.ukuran_font_isi === 'kecil' ? '[&_*]:!text-[9px]' : settings.ukuran_font_isi === 'besar' ? '[&_*]:!text-[13px]' : '[&_*]:!text-[11px]';

  const handleBluetoothPrint = async () => {
    setIsPrinting(true);
    setBluetoothError('');
    setPrintStatus('Menghubungkan printer...');

    try {
      if (!bluetoothPrinter.isConnected) {
        const connectRes = await bluetoothPrinter.connect();
        if (!connectRes.success) {
          setBluetoothError(connectRes.error || 'Gagal konek printer.');
          setIsPrinting(false);
          setPrintStatus('');
          return;
        }
      }

      setPrintStatus('Mengirim struk ke printer...');
      const res = await bluetoothPrinter.printReceipt(order, settings, isKitchenTicket);
      if (!res.success) {
        setBluetoothError(res.error || 'Gagal mencetak struk.');
      } else {
        setPrintStatus('Struk berhasil dicetak!');
      }
    } catch (err: any) {
      setBluetoothError(err.message || 'Error koneksi Bluetooth');
    } finally {
      setIsPrinting(false);
    }
  };

  const handleSystemPrint = () => {
    const receipt = document.getElementById('printable-receipt');
    if (!receipt) {
      setPrintStatus('Struk belum siap untuk dicetak.');
      return;
    }

    const printWindow = window.open('', '_blank', 'width=420,height=720');
    if (!printWindow) {
      setPrintStatus('Popup cetak diblokir browser. Izinkan popup lalu coba lagi.');
      window.print();
      return;
    }

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((node) => node.outerHTML)
      .join('');

    printWindow.document.write(`<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Struk ${order.nomor_struk}</title>
  ${styles}
  <style>
    @page { size: 80mm auto; margin: 0; }
    html, body { width: 80mm; margin: 0; padding: 0; background: #fff; }
    #printable-receipt, #printable-receipt * { visibility: visible !important; }
    #printable-receipt {
      position: static !important;
      display: block !important;
      width: 80mm !important;
      min-height: auto !important;
      box-sizing: border-box !important;
      margin: 0 !important;
      padding: 10px !important;
      border: 0 !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      background: #fff !important;
      color: #111 !important;
    }
  </style>
</head>
<body>${receipt.outerHTML}<script>window.onload = function () { setTimeout(function () { window.focus(); window.print(); }, 200); };</script></body>
</html>`);
    printWindow.document.close();
    setPrintStatus('Membuka dialog cetak browser...');
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        const text = `STRUK ${settings.nama_usaha}\nNo: ${order.nomor_struk}\nTotal: ${formatRupiah(
          order.total
        )}\nTanggal: ${formatDateTime(order.waktu_pesan)}`;
        await navigator.share({
          title: `Struk ${order.nomor_struk}`,
          text,
        });
      } catch {
        // User cancelled share
      }
    } else {
      // Copy to clipboard fallback
      const text = `STRUK ${settings.nama_usaha}\nNo: ${order.nomor_struk}\nTotal: ${formatRupiah(
        order.total
      )}`;
      navigator.clipboard.writeText(text);
      setPrintStatus('Teks struk disalin ke clipboard!');
      setTimeout(() => setPrintStatus(''), 2500);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isKitchenTicket ? 'Tiket Dapur / Bar' : 'Struk Pembayaran'}
      subtitle={`No. #${order.nomor_struk}`}
      maxWidth="md"
    >
      <div className="flex flex-col gap-4">
        {/* Success Alert Banner */}
        <div className="bg-[#BBF7D0] border-[2px] border-[#111111] p-3 rounded-[6px] shadow-[1px_1px_0_#111111] flex items-center gap-2.5">
          <CheckCircle2 size={22} className="text-[#111111] shrink-0" strokeWidth={2.5} />
          <div>
            <p className="font-display font-black text-xs uppercase tracking-wide text-[#111111]">
              {isKitchenTicket ? 'Pesanan Berhasil Disimpan' : 'Transaksi Berhasil Dibayar!'}
            </p>
            <p className="text-[11px] font-medium text-neutral-800">
              {isKitchenTicket
                ? 'Status: Belum Dibayar. Pesanan telah masuk ke daftar antrean.'
                : 'Status: Lunas. Terima kasih atas transaksinya.'}
            </p>
          </div>
        </div>

        {/* Printable Receipt Paper Container */}
        <div
          id="printable-receipt"
          className={`bg-white border-[2.5px] border-[#111111] rounded-[8px] p-5 shadow-[2px_2px_0_#111111] font-mono-code text-[#111111] space-y-2 select-text ${receiptBodyFontClass}`}
        >
          {/* Header */}
          <div className="text-center space-y-0.5 border-b-[2px] border-dashed border-[#111111] pb-3">
            <h3 className={`overflow-hidden text-ellipsis whitespace-nowrap font-display font-black uppercase tracking-tight text-[#111111] ${businessFontClass}`}>
              {settings.nama_usaha || 'NGASIRAN CAFE'}
            </h3>
            {settings.alamat && <p className="text-[11px] text-neutral-600">{settings.alamat}</p>}
            {settings.telepon && <p className="text-[11px] text-neutral-600">Telp: {settings.telepon}</p>}
            {settings.header_struk && (
              <p className="text-[10px] text-neutral-500 italic mt-1">{settings.header_struk}</p>
            )}
          </div>

          {/* Meta Info */}
          <div className="py-2 border-b-[2px] border-dashed border-[#111111] text-[11px] space-y-1">
            <div className="flex justify-between">
              <span>No. Struk</span>
              <span className="font-bold">{order.nomor_struk}</span>
            </div>
            <div className="flex justify-between">
              <span>Tipe Order</span>
              <span className="font-bold">
                {order.tipe === 'dine_in' ? `Meja ${order.nomor_meja || '-'}` : 'Take Away'}
              </span>
            </div>
            {order.nama_pelanggan && (
              <div className="flex justify-between">
                <span>Pelanggan</span>
                <span className="font-bold">{order.nama_pelanggan}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Waktu</span>
              <span>{formatDateTime(order.waktu_pesan)}</span>
            </div>
            <div className="flex justify-between">
              <span>Kasir</span>
              <span>{order.kasir_nama || 'Kasir'}</span>
            </div>
          </div>

          {/* Items */}
          <div className="py-2 space-y-2">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex flex-col">
                <div className="flex justify-between font-bold text-xs">
                  <span>{item.menu_nama}</span>
                  <span>{formatRupiah(item.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-neutral-600">
                  <span>
                    {item.qty} x {formatRupiah(item.harga)}
                  </span>
                </div>
                {item.catatan && (
                  <span className="text-[10px] text-neutral-500 italic">↳ {item.catatan}</span>
                )}
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="border-t-[2px] border-dashed border-[#111111] pt-2 space-y-1 text-xs">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-bold">{formatRupiah(order.subtotal)}</span>
            </div>
            {order.diskon_nominal > 0 && (
              <div className="flex justify-between text-[#FF5C8A] font-bold">
                <span>Diskon</span>
                <span>-{formatRupiah(order.diskon_nominal)}</span>
              </div>
            )}
            {order.pajak_nominal > 0 && (
              <div className="flex justify-between text-neutral-600">
                <span>Pajak ({settings.pajak_persen}%)</span>
                <span>{formatRupiah(order.pajak_nominal)}</span>
              </div>
            )}

            <div className="border-t-[2px] border-double border-[#111111] pt-1.5 flex justify-between font-display font-black text-sm">
              <span>TOTAL</span>
              <span className="text-base">{formatRupiah(order.total)}</span>
            </div>

            {order.pembayaran && (
              <div className="pt-1.5 space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Metode</span>
                  <span className="uppercase font-bold">{order.pembayaran.metode}</span>
                </div>
                <div className="flex justify-between">
                  <span>Diterima</span>
                  <span>{formatRupiah(order.pembayaran.uang_diterima)}</span>
                </div>
                {order.pembayaran.kembalian > 0 && (
                  <div className="flex justify-between font-bold text-[#2563EB]">
                    <span>Kembalian</span>
                    <span>{formatRupiah(order.pembayaran.kembalian)}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Struk */}
          <div className="border-t-[2px] border-dashed border-[#111111] pt-3 text-center text-[10px] text-neutral-500 space-y-0.5">
            <p>{settings.footer_struk || 'Terima kasih atas kunjungan Anda!'}</p>
            <p className="font-mono-code font-bold text-[9px] text-[#111111]">NGASIRAN POS</p>
          </div>
        </div>

        {/* Print Feedback / Messages */}
        {printStatus && (
          <div className="p-2.5 bg-[#FEF9C3] border-[2px] border-[#111111] rounded-[6px] text-xs font-bold text-center">
            {printStatus}
          </div>
        )}

        {bluetoothError && (
          <div className="p-2.5 bg-red-50 border-[2px] border-[#BA1A1A] rounded-[6px] text-xs font-bold text-[#BA1A1A] flex items-start gap-1.5">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{bluetoothError}</span>
          </div>
        )}

        {/* Print & Share Action Controls */}
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            variant="cobalt"
            size="md"
            onClick={handleBluetoothPrint}
            disabled={isPrinting}
            leftIcon={<Bluetooth size={16} />}
          >
            {isPrinting ? 'Mencetak...' : 'Cetak Bluetooth'}
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={handleSystemPrint}
            leftIcon={<Printer size={16} />}
          >
            Cetak Browser / PDF
          </Button>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleShare}
            leftIcon={<Share2 size={15} />}
            className="flex-1"
          >
            Bagikan Struk
          </Button>

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={onClose}
            className="flex-1 font-black"
          >
            Selesai / Order Baru
          </Button>
        </div>
      </div>
    </Modal>
  );
};
