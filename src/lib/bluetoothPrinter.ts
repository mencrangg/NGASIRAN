/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Bluetooth Thermal Printer driver using Web Bluetooth API & ESC/POS commands
 * Supports 58mm (32 chars/line) & 80mm (48 chars/line) with browser print / PDF fallback.
 */

import { Order, Pengaturan } from '../types';
import { formatDateTime, formatRupiah } from './currency';

// Common ESC/POS Bluetooth Printer Service UUIDs
const PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
];

const PRINTER_CHARACTERISTICS = [
  '00002af1-0000-1000-8000-00805f9b34fb',
  'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f',
  '49535343-1e4d-4bd9-ba61-23c647249616',
];

// ESC/POS Commands
const ESC = '\x1B';
const GS = '\x1D';

export class BluetoothPrinterService {
  private static instance: BluetoothPrinterService;
  private device: any = null;
  private characteristic: any = null;
  public deviceName: string | null = null;
  public isConnected: boolean = false;

  public static getInstance(): BluetoothPrinterService {
    if (!BluetoothPrinterService.instance) {
      BluetoothPrinterService.instance = new BluetoothPrinterService();
    }
    return BluetoothPrinterService.instance;
  }

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  public async connect(): Promise<{ success: boolean; deviceName?: string; error?: string }> {
    if (!this.isSupported()) {
      return {
        success: false,
        error: 'Web Bluetooth tidak didukung di browser ini. Gunakan Google Chrome di Android/PC, atau gunakan opsi cetak sistem/PDF.',
      };
    }

    try {
      const nav = navigator as any;
      const device = await nav.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: PRINTER_SERVICES,
      });

      if (!device) {
        return { success: false, error: 'Tidak ada printer yang dipilih.' };
      }

      this.device = device;
      this.deviceName = device.name || 'Bluetooth Thermal Printer';

      const server = await device.gatt.connect();

      // Find suitable service and write characteristic
      let targetChar: any = null;
      for (const serviceUuid of PRINTER_SERVICES) {
        try {
          const service = await server.getPrimaryService(serviceUuid);
          const chars = await service.getCharacteristics();
          for (const char of chars) {
            if (char.properties.write || char.properties.writeWithoutResponse) {
              targetChar = char;
              break;
            }
          }
          if (targetChar) break;
        } catch {
          // Continue searching other services
        }
      }

      // If not found in known services, inspect all services
      if (!targetChar) {
        try {
          const services = await server.getPrimaryServices();
          for (const service of services) {
            const chars = await service.getCharacteristics();
            for (const char of chars) {
              if (char.properties.write || char.properties.writeWithoutResponse) {
                targetChar = char;
                break;
              }
            }
            if (targetChar) break;
          }
        } catch (e) {
          console.warn('Fallback search failed', e);
        }
      }

      if (!targetChar) {
        throw new Error('Karakteristik cetak tidak ditemukan pada perangkat Bluetooth ini.');
      }

      this.characteristic = targetChar;
      this.isConnected = true;

      // Handle disconnect
      device.addEventListener('gattserverdisconnected', () => {
        this.isConnected = false;
        this.characteristic = null;
      });

      return { success: true, deviceName: this.deviceName || 'Thermal Printer' };
    } catch (err: any) {
      this.isConnected = false;
      return { success: false, error: err.message || 'Gagal menyambungkan printer.' };
    }
  }

  public disconnect(): void {
    if (this.device && this.device.gatt.connected) {
      this.device.gatt.disconnect();
    }
    this.isConnected = false;
    this.deviceName = null;
    this.characteristic = null;
  }

  /**
   * Send raw byte buffer to printer in chunks (max 512 bytes per chunk)
   */
  private async sendRaw(buffer: Uint8Array): Promise<void> {
    if (!this.characteristic) {
      throw new Error('Printer belum terhubung via Bluetooth.');
    }

    const CHUNK_SIZE = 128;
    for (let i = 0; i < buffer.length; i += CHUNK_SIZE) {
      const chunk = buffer.slice(i, i + CHUNK_SIZE);
      if (this.characteristic.writeValueWithoutResponse) {
        await this.characteristic.writeValueWithoutResponse(chunk);
      } else {
        await this.characteristic.writeValue(chunk);
      }
      // Small pause between chunks to avoid buffer overrun
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  }

  /**
   * Generates ESC/POS byte array for a receipt
   */
  public generateReceiptBytes(
    order: Order,
    settings: Pengaturan,
    isKitchenTicket: boolean = false
  ): Uint8Array {
    const is80 = settings.ukuran_kertas === '80mm';
    const lineWidth = is80 ? 48 : 32;
    const businessSize = settings.ukuran_font_nama === 'besar' ? `${GS}!\x11` : settings.ukuran_font_nama === 'kecil' ? `${GS}!\x00` : `${GS}!\x01`;
    const contentSize = settings.ukuran_font_isi === 'besar' ? `${GS}!\x01` : `${GS}!\x00`;

    const alignCenter = `${ESC}a\x01`;
    const alignLeft = `${ESC}a\x00`;
    const alignRight = `${ESC}a\x02`;
    const boldOn = `${ESC}E\x01`;
    const boldOff = `${ESC}E\x00`;
    const doubleHeightOn = `${GS}!\x11`;
    const normalSize = `${GS}!\x00`;
    const lineFeed = '\n';
    const cutPaper = `${GS}V\x41\x03`;
    const initPrinter = `${ESC}@`;

    const divider = '-'.repeat(lineWidth) + lineFeed;
    const doubleDivider = '='.repeat(lineWidth) + lineFeed;

    const truncate = (value: string, max: number): string => value.length > max ? value.slice(0, Math.max(0, max - 3)) + '...' : value;
    const padRow = (left: string, right: string): string => {
      const spaceNeeded = lineWidth - left.length - right.length;
      if (spaceNeeded < 1) {
        return left + ' ' + right + lineFeed;
      }
      return left + ' '.repeat(spaceNeeded) + right + lineFeed;
    };

    let text = initPrinter;

    if (isKitchenTicket) {
      text += alignCenter + boldOn + doubleHeightOn + 'TIKET DAPUR / BAR' + lineFeed;
      text += normalSize + boldOff;
      text += (order.tipe === 'dine_in' ? `[ DINE IN - MEJA ${order.nomor_meja || '-'} ]` : '[ TAKE AWAY ]') + lineFeed;
      text += `Pesanan #${order.nomor_struk}` + lineFeed;
      text += `Waktu: ${formatDateTime(order.waktu_pesan)}` + lineFeed;
      if (order.nama_pelanggan) {
        text += `Pelanggan: ${order.nama_pelanggan}` + lineFeed;
      }
      text += divider;
      text += alignLeft + boldOn;
      for (const item of order.items) {
        text += `${item.qty}x ${item.menu_nama}` + lineFeed;
        if (item.catatan) {
          text += `   ↳ Catatan: ${item.catatan}` + lineFeed;
        }
      }
      text += boldOff;
      text += divider;
      text += alignCenter + lineFeed + lineFeed + cutPaper;
    } else {
      // Regular customer receipt
      text += alignCenter + boldOn + businessSize;
      text += truncate(settings.nama_usaha || 'NGASIRAN CAFE', settings.ukuran_font_nama === 'besar' ? Math.floor(lineWidth / 2) : settings.ukuran_font_nama === 'sedang' ? Math.floor(lineWidth / 1.5) : lineWidth) + lineFeed;
      text += contentSize + boldOff;

      if (settings.alamat) {
        text += settings.alamat + lineFeed;
      }
      if (settings.telepon) {
        text += `Telp: ${settings.telepon}` + lineFeed;
      }
      if (settings.header_struk) {
        text += settings.header_struk + lineFeed;
      }

      text += divider;
      text += alignLeft;
      text += padRow(`No: ${order.nomor_struk}`, order.tipe === 'dine_in' ? `Meja ${order.nomor_meja || '-'}` : 'Take Away');
      text += padRow(`Waktu: ${formatDateTime(order.waktu_pesan)}`, `Kasir: ${order.kasir_nama || 'Kasir'}`);
      if (order.nama_pelanggan) {
        text += `Pelanggan: ${order.nama_pelanggan}` + lineFeed;
      }
      text += divider;

      for (const item of order.items) {
        text += boldOn + item.menu_nama + boldOff + lineFeed;
        const itemLine = `  ${item.qty} x ${formatRupiah(item.harga)}`;
        const subLine = formatRupiah(item.subtotal);
        text += padRow(itemLine, subLine);
        if (item.catatan) {
          text += `    ↳ ${item.catatan}` + lineFeed;
        }
      }

      text += divider;
      text += padRow('Subtotal', formatRupiah(order.subtotal));

      if (order.diskon_nominal > 0) {
        text += padRow('Diskon', `-${formatRupiah(order.diskon_nominal)}`);
      }

      if (order.pajak_nominal > 0) {
        text += padRow(`Pajak (${settings.pajak_persen}%)`, formatRupiah(order.pajak_nominal));
      }

      text += doubleDivider;
      text += boldOn + padRow('TOTAL', formatRupiah(order.total)) + boldOff;

      if (order.pembayaran) {
        text += padRow(`Bayar (${order.pembayaran.metode.toUpperCase()})`, formatRupiah(order.pembayaran.uang_diterima));
        if (order.pembayaran.kembalian > 0) {
          text += padRow('Kembalian', formatRupiah(order.pembayaran.kembalian));
        }
      }

      text += divider;
      text += alignCenter;
      if (settings.footer_struk) {
        text += settings.footer_struk + lineFeed;
      } else {
        text += 'Terima kasih atas kunjungan Anda!' + lineFeed;
      }
      text += 'Powered by NGASIRAN POS' + lineFeed;
      text += lineFeed + lineFeed + cutPaper;
    }

    // Convert string to bytes using TextEncoder (ASCII/UTF-8)
    const encoder = new TextEncoder();
    return encoder.encode(text);
  }

  public async printReceipt(order: Order, settings: Pengaturan, isKitchenTicket: boolean = false): Promise<{ success: boolean; error?: string }> {
    if (!this.isConnected || !this.characteristic) {
      return {
        success: false,
        error: 'Printer Bluetooth belum terhubung. Silakan sambungkan printer atau gunakan Cetak Browser/PDF.',
      };
    }

    try {
      const bytes = this.generateReceiptBytes(order, settings, isKitchenTicket);
      await this.sendRaw(bytes);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Gagal mengirim data ke printer.' };
    }
  }

  public async printTest(settings: Pengaturan): Promise<{ success: boolean; error?: string }> {
    if (!this.isConnected || !this.characteristic) {
      return { success: false, error: 'Printer Bluetooth belum terhubung.' };
    }

    try {
      const is80 = settings.ukuran_kertas === '80mm';
      const lineWidth = is80 ? 48 : 32;
      const text = `${ESC}@${ESC}a\x01${GS}!\x11${settings.nama_usaha || 'NGASIRAN'}\n` +
        `${GS}!\x00TEST PRINT BERHASIL!\n` +
        `${'-'.repeat(lineWidth)}\n` +
        `Kertas: ${settings.ukuran_kertas}\n` +
        `Tanggal: ${new Date().toLocaleDateString('id-ID')}\n` +
        `Printer Bluetooth Siap Digunakan.\n\n\n${GS}V\x41\x03`;
      const bytes = new TextEncoder().encode(text);
      await this.sendRaw(bytes);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Gagal mengirim test print.' };
    }
  }
}

export const bluetoothPrinter = BluetoothPrinterService.getInstance();
