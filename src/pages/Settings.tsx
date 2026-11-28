/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Pengaturan (Settings Screen) - Business profile, Tax, Receipt format, Bluetooth Printer, and Master PIN
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Settings as SettingsIcon,
  Store,
  Receipt,
  Percent,
  Bluetooth,
  Lock,
  Printer,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  ArrowLeft,
  Bell,
  Volume2,
  Crown,
  CalendarDays,
  CreditCard,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useOrderNotification } from '../context/OrderNotificationContext';
import { Pengaturan } from '../types';
import { bluetoothPrinter } from '../lib/bluetoothPrinter';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';

export const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { user, isOwner, canChangePin } = useAuth();
  const { hasNotificationPermission, requestPermission, playTestChime } = useOrderNotification();
  const [settings, setSettings] = useState<Pengaturan>({
    nama_usaha: '',
    alamat: '',
    telepon: '',
    pajak_persen: 10,
    pajak_aktif: true,
    header_struk: '',
    footer_struk: '',
    ukuran_kertas: '58mm',
    ukuran_font_nama: 'sedang',
    ukuran_font_isi: 'sedang',
    pin_configured: true,
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<string>('');
  const [saveError, setSaveError] = useState<string>('');

  // Bluetooth Printer status
  const [isPrinterConnected, setIsPrinterConnected] = useState<boolean>(bluetoothPrinter.isConnected);
  const [printerName, setPrinterName] = useState<string | null>(bluetoothPrinter.deviceName);
  const [printerFeedback, setPrinterFeedback] = useState<string>('');

  // Change PIN Modal
  const [isPinModalOpen, setIsPinModalOpen] = useState<boolean>(false);
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPin, setNewPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');
  const [pinSuccess, setPinSuccess] = useState<string>('');
  const [isSubmittingPin, setIsSubmittingPin] = useState<boolean>(false);
  const [subscription, setSubscription] = useState<{ plan: string; expires_at: string } | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('ngasiran_demo_subscription');
      if (saved) setSubscription(JSON.parse(saved));
    } catch (_) {}
  }, []);

  useEffect(() => {
    async function loadSettings() {
      setIsLoading(true);
      try {
        const res = await apiRequest('get_pengaturan');
        if (res.ok && res.data?.settings) {
          setSettings(res.data.settings);
        }
      } catch (err) {
        console.error('Failed to load settings', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadSettings();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess('');
    setSaveError('');

    try {
      const res = await apiRequest('update_pengaturan', { settings });
      if (res.ok) {
        setSaveSuccess('Pengaturan berhasil disimpan!');
        setTimeout(() => setSaveSuccess(''), 3000);
      } else {
        setSaveError(res.error || 'Gagal menyimpan pengaturan');
      }
    } catch (err: any) {
      setSaveError(err.message || 'Error simpan pengaturan');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConnectPrinter = async () => {
    setPrinterFeedback('Mencari printer bluetooth...');
    const res = await bluetoothPrinter.connect();
    if (res.success) {
      setIsPrinterConnected(true);
      setPrinterName(res.deviceName || 'Thermal Printer');
      setPrinterFeedback('Printer Bluetooth terhubung!');
    } else {
      setPrinterFeedback(`Gagal: ${res.error}`);
    }
  };

  const handleDisconnectPrinter = () => {
    bluetoothPrinter.disconnect();
    setIsPrinterConnected(false);
    setPrinterName(null);
    setPrinterFeedback('Printer terputus');
  };

  const handleTestPrint = async () => {
    setPrinterFeedback('Mengirim test print...');
    const res = await bluetoothPrinter.printTest(settings);
    if (res.success) {
      setPrinterFeedback('Test print sukses tercetak!');
    } else {
      setPrinterFeedback(`Error: ${res.error}`);
    }
  };

  const handleChangePin = async () => {
    if (!currentPassword) {
      setPinError('Password akun diperlukan untuk verifikasi.');
      return;
    }
    if (newPin.length < 4 || newPin.length > 6) {
      setPinError('PIN harus 4 sampai 6 digit angka.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('Konfirmasi PIN baru tidak cocok.');
      return;
    }

    setIsSubmittingPin(true);
    setPinError('');
    setPinSuccess('');

    try {
      const res = await apiRequest('change_pin', {
        current_password: currentPassword,
        new_pin: newPin,
      });

      if (res.ok) {
        setPinSuccess('PIN Supervisor berhasil diubah!');
        setTimeout(() => {
          setIsPinModalOpen(false);
          setCurrentPassword('');
          setNewPin('');
          setConfirmPin('');
          setPinSuccess('');
        }, 1500);
      } else {
        setPinError(res.error || 'Gagal mengubah PIN');
      }
    } catch (err: any) {
      setPinError(err.message || 'Error ubah PIN');
    } finally {
      setIsSubmittingPin(false);
    }
  };

  return (
    <div className="flex-1 w-full p-3 sm:p-4 lg:px-8 lg:py-6 flex flex-col gap-5">
      {/* Page Title */}
      <div className="page-sticky-header flex items-center gap-3 bg-[#FFF8E7] py-2">
        <button
          type="button"
          onClick={() => navigate('/lainnya')}
          className="w-10 h-10 bg-white hover:bg-[#FFEA00] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] flex items-center justify-center text-[#121212] cursor-pointer transition-colors shrink-0"
          title="Kembali ke Lainnya"
        >
          <ArrowLeft size={20} strokeWidth={2.8} />
        </button>
        <div>
          <h2 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight text-[#121212] flex items-center gap-2">
            <SettingsIcon size={26} strokeWidth={2.5} />
            <span>Pengaturan Usaha & Kasir</span>
          </h2>
          <p className="text-xs font-medium text-neutral-600 mt-0.5">
            Atur profil kafe, konfigurasi pajak struk, printer bluetooth thermal, dan PIN otorisasi.
          </p>
        </div>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-[#BBF7D0] border-[2px] border-[#121212] rounded-[10px] shadow-[1px_1px_0_#121212] flex items-center gap-2 text-xs font-bold">
          <CheckCircle2 size={18} />
          <span>{saveSuccess}</span>
        </div>
      )}

      {saveError && (
        <div className="p-3 bg-red-50 border-[2px] border-[#BA1A1A] rounded-[10px] text-xs font-bold text-[#BA1A1A] flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{saveError}</span>
        </div>
      )}

      {isOwner && <section className="bg-[#121212] text-white rounded-[12px] border-[2px] border-[#121212] shadow-[2px_2px_0_#FFEA00] p-4 sm:p-5"><div className="flex items-start justify-between gap-3"><div className="flex gap-3"><div className="w-10 h-10 shrink-0 bg-[#FFEA00] text-[#121212] border-2 border-white rounded-[10px] flex items-center justify-center"><Crown size={20} /></div><div><p className="font-display font-black text-sm uppercase">Langganan NGASIRAN</p><p className="text-xs text-neutral-300 mt-0.5">Simulasi SaaS untuk demonstrasi akademik.</p></div></div><span className="bg-[#A3E635] text-[#121212] border border-white rounded px-2 py-1 text-[10px] font-black uppercase">Aktif Demo</span></div><div className="grid sm:grid-cols-3 gap-2 mt-4 text-xs"><div className="p-2.5 border border-neutral-600 rounded-[5px]"><p className="text-[9px] uppercase text-neutral-400">Paket</p><p className="font-display font-black uppercase mt-0.5">{subscription?.plan || 'Pro'}</p></div><div className="p-2.5 border border-neutral-600 rounded-[5px]"><p className="text-[9px] uppercase text-neutral-400">Metode</p><p className="font-bold mt-0.5 flex gap-1 items-center"><CreditCard size={13} /> Demo</p></div><div className="p-2.5 border border-neutral-600 rounded-[5px]"><p className="text-[9px] uppercase text-neutral-400">Berakhir</p><p className="font-bold mt-0.5 flex gap-1 items-center"><CalendarDays size={13} /> {subscription?.expires_at ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(subscription.expires_at)) : '30 hari demo'}</p></div></div><p className="mt-3 text-[10px] text-neutral-400">Tidak ada tagihan maupun pembayaran nyata pada versi ini.</p></section>}

      <form onSubmit={handleSaveSettings} className="space-y-5">
        {/* SECTION 1: Profil Usaha */}
        <div className="bg-white rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] p-4 sm:p-5 flex flex-col gap-3.5">
          <div className="flex items-center gap-2 border-b border-neutral-200 pb-2">
            <Store size={20} className="text-[#2563EB]" strokeWidth={2.5} />
            <h3 className="font-display font-black text-sm uppercase tracking-wide text-[#121212]">
              1. Profil Usaha (Tampil Di Struk)
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Input
              label="Nama Usaha / Kafe"
              required
              value={settings.nama_usaha}
              onChange={(e) => setSettings({ ...settings, nama_usaha: e.target.value })}
              placeholder="Contoh: Kopi & Cerita Kemang"
            />

            <Input
              label="Nomor Telepon / WhatsApp"
              value={settings.telepon}
              onChange={(e) => setSettings({ ...settings, telepon: e.target.value })}
              placeholder="Contoh: 0812-3456-7890"
            />
          </div>

          <Input
            label="Alamat Lengkap"
            value={settings.alamat}
            onChange={(e) => setSettings({ ...settings, alamat: e.target.value })}
            placeholder="Contoh: Jl. Kemang Raya No. 42B, Jakarta Selatan"
          />
        </div>

        {/* SECTION 2: Pajak Restoran */}
        <div className="bg-white rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] p-4 sm:p-5 flex flex-col gap-3.5">
          <div className="flex items-center gap-2 border-b border-neutral-200 pb-2">
            <Percent size={20} className="text-[#FFEA00]" strokeWidth={2.5} />
            <h3 className="font-display font-black text-sm uppercase tracking-wide text-[#121212]">
              2. Pajak Penjualan / Restoran (PB1)
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212] block mb-1">
                Persentase Pajak (%)
              </label>
              <input
                type="number"
                min="0"
                max="50"
                value={settings.pajak_persen}
                onChange={(e) =>
                  setSettings({ ...settings, pajak_persen: parseInt(e.target.value, 10) || 0 })
                }
                className="w-full h-12 px-3 bg-white text-[#121212] font-bold text-sm rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none focus:bg-[#FEF9C3]"
              />
            </div>

            <div>
              <label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212] block mb-1">
                Status Default Pajak
              </label>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, pajak_aktif: !settings.pajak_aktif })}
                className={`w-full h-12 rounded-[10px] border-[2px] border-[#121212] font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  settings.pajak_aktif
                    ? 'bg-[#A3E635] text-[#121212] shadow-[1px_1px_0_#121212]'
                    : 'bg-neutral-200 text-neutral-600'
                }`}
              >
                <span>{settings.pajak_aktif ? 'Aktif Otomatis' : 'Nonaktif'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* SECTION 3: Format & Ukuran Struk */}
        <div className="bg-white rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] p-4 sm:p-5 flex flex-col gap-3.5">
          <div className="flex items-center gap-2 border-b border-neutral-200 pb-2">
            <Receipt size={20} className="text-[#FF5C8A]" strokeWidth={2.5} />
            <h3 className="font-display font-black text-sm uppercase tracking-wide text-[#121212]">
              3. Format Kertas & Pesan Struk
            </h3>
          </div>

          <div>
            <label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212] block mb-1.5">
              Lebar Kertas Printer Thermal
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSettings({ ...settings, ukuran_kertas: '58mm' })}
                className={`h-11 rounded-[10px] border-[2px] border-[#121212] font-display text-xs font-extrabold uppercase tracking-wide cursor-pointer transition-all ${
                  settings.ukuran_kertas === '58mm'
                    ? 'bg-[#FFEA00] text-[#121212] shadow-[1px_1px_0_#121212]'
                    : 'bg-white text-neutral-600'
                }`}
              >
                58 mm (Standar Mini POS)
              </button>

              <button
                type="button"
                onClick={() => setSettings({ ...settings, ukuran_kertas: '80mm' })}
                className={`h-11 rounded-[10px] border-[2px] border-[#121212] font-display text-xs font-extrabold uppercase tracking-wide cursor-pointer transition-all ${
                  settings.ukuran_kertas === '80mm'
                    ? 'bg-[#FFEA00] text-[#121212] shadow-[1px_1px_0_#121212]'
                    : 'bg-white text-neutral-600'
                }`}
              >
                80 mm (Printer Besar)
              </button>
            </div>
          </div>

          <div className="grid gap-3.5 lg:grid-cols-[minmax(0,1fr)_220px]">
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Input
                  label="Catatan Header Struk"
                  value={settings.header_struk}
                  onChange={(e) => setSettings({ ...settings, header_struk: e.target.value })}
                  placeholder="Contoh: Selamat Menikmati Racikan Kami"
                />

                <Input
                  label="Catatan Footer Struk"
                  value={settings.footer_struk}
                  onChange={(e) => setSettings({ ...settings, footer_struk: e.target.value })}
                  placeholder="Contoh: IG: @kafe • WiFi Password"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div><p className="mb-1 font-display text-xs font-bold uppercase tracking-wider">Ukuran Nama Usaha</p><div className="grid grid-cols-3 gap-1.5">{(['kecil', 'sedang', 'besar'] as const).map((size) => <button key={size} type="button" onClick={() => setSettings({ ...settings, ukuran_font_nama: size })} className={`h-10 rounded-[5px] border-[2px] border-[#121212] text-[10px] font-black uppercase ${settings.ukuran_font_nama === size ? 'bg-[#FFEA00] shadow-[1px_1px_0_#121212]' : 'bg-white'}`}>{size}</button>)}</div><p className="mt-1 text-[10px] text-neutral-500">Pilih kecil untuk nama usaha panjang.</p></div>
                <div><p className="mb-1 font-display text-xs font-bold uppercase tracking-wider">Ukuran Isi Struk</p><div className="grid grid-cols-3 gap-1.5">{(['kecil', 'sedang', 'besar'] as const).map((size) => <button key={size} type="button" onClick={() => setSettings({ ...settings, ukuran_font_isi: size })} className={`h-10 rounded-[5px] border-[2px] border-[#121212] text-[10px] font-black uppercase ${settings.ukuran_font_isi === size ? 'bg-[#FFEA00] shadow-[1px_1px_0_#121212]' : 'bg-white'}`}>{size}</button>)}</div><p className="mt-1 text-[10px] text-neutral-500">Memengaruhi detail dan total struk.</p></div>
              </div>
            </div>
            <div className="rounded-[10px] border-[2px] border-[#121212] bg-[#FFF8E7] p-3 shadow-[1px_1px_0_#121212]"><p className="mb-2 font-display text-[10px] font-black uppercase">Preview Struk</p><div className={`mx-auto border border-dashed border-[#121212] bg-white p-3 font-mono-code text-center ${settings.ukuran_kertas === '58mm' ? 'w-[150px]' : 'w-[190px]'} ${settings.ukuran_font_isi === 'kecil' ? 'text-[8px]' : settings.ukuran_font_isi === 'besar' ? 'text-[11px]' : 'text-[9px]'}`}><p className={`overflow-hidden text-ellipsis whitespace-nowrap font-display font-black uppercase ${settings.ukuran_font_nama === 'kecil' ? 'text-[10px]' : settings.ukuran_font_nama === 'besar' ? 'text-[15px]' : 'text-[12px]'}`}>{settings.nama_usaha || 'NAMA USAHA'}</p><p className="mt-1 truncate text-neutral-500">{settings.alamat || 'Alamat usaha'}</p><p className="border-y border-dashed border-[#121212] py-1.5">Kopi Susu <span className="float-right">22.000</span><br />Subtotal <span className="float-right">22.000</span><br /><b>Total</b> <b className="float-right">22.000</b></p><p className="mt-1 truncate text-neutral-500">{settings.footer_struk || 'Terima kasih'}</p></div><p className="mt-2 text-[10px] leading-relaxed text-neutral-500">Preview berubah langsung. Nama usaha dipaksa satu baris.</p></div>
          </div>
        </div>

        {/* SECTION 4: Printer Bluetooth Hardware */}
        <div className="bg-white rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] p-4 sm:p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2">
            <div className="flex items-center gap-2">
              <Bluetooth size={20} className="text-[#2563EB]" strokeWidth={2.5} />
              <h3 className="font-display font-black text-sm uppercase tracking-wide text-[#121212]">
                4. Printer Bluetooth Thermal (ESC/POS)
              </h3>
            </div>
            {isPrinterConnected && (
              <span className="text-[10px] font-black uppercase bg-[#A3E635] text-[#121212] px-2 py-0.5 rounded-full border border-[#121212]">
                Terhubung: {printerName}
              </span>
            )}
          </div>

          <p className="text-xs text-neutral-600">
            Hubungkan printer bluetooth thermal langsung dari browser (Chrome Android / Windows / macOS).
          </p>

          <div className="flex flex-wrap gap-2">
            {!isPrinterConnected ? (
              <Button
                type="button"
                variant="cobalt"
                onClick={handleConnectPrinter}
                leftIcon={<Bluetooth size={16} />}
              >
                Sambungkan Printer Bluetooth
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="lime"
                  onClick={handleTestPrint}
                  leftIcon={<Printer size={16} />}
                >
                  Kirim Test Print
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleDisconnectPrinter}
                >
                  Putuskan Sambungan
                </Button>
              </>
            )}
          </div>

          {printerFeedback && (
            <p className="text-xs font-bold text-[#121212] bg-neutral-100 p-2 rounded border border-neutral-300">
              ℹ️ {printerFeedback}
            </p>
          )}
        </div>

        {/* SECTION 5: Notifikasi Suara & Browser Pesanan Masuk */}
        <div className="bg-white rounded-[12px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] p-4 sm:p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2">
            <div className="flex items-center gap-2">
              <Bell size={20} className="text-[#FFEA00]" strokeWidth={2.5} />
              <h3 className="font-display font-black text-sm uppercase tracking-wide text-[#121212]">
                5. Notifikasi Suara Bel & Notifikasi Browser
              </h3>
            </div>
            <span
              className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-[#121212] ${
                hasNotificationPermission ? 'bg-[#A3E635] text-[#121212]' : 'bg-[#FFEA00] text-[#121212]'
              }`}
            >
              {hasNotificationPermission ? 'Notifikasi Aktif' : 'Perlu Izin'}
            </span>
          </div>

          <p className="text-xs text-neutral-600">
            Perangkat kasir akan otomatis membunyikan lonceng (chime ding) dan memunculkan pop-up pemberitahuan setiap ada pelanggan yang memesan makanan via QR meja.
          </p>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="primary"
              onClick={playTestChime}
              leftIcon={<Volume2 size={16} strokeWidth={2.5} />}
              className="bg-[#FFEA00] font-black"
            >
              Uji Coba Nada Lonceng Kasir
            </Button>

            {!hasNotificationPermission && (
              <Button
                type="button"
                variant="cobalt"
                onClick={requestPermission}
                leftIcon={<Bell size={16} strokeWidth={2.5} />}
              >
                Aktifkan Notifikasi Sistem Browser
              </Button>
            )}
          </div>
        </div>

        {/* SECTION 6: PIN Supervisor (Owner Only) */}
        <div className="bg-[#FFF8E7] rounded-[12px] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] p-4 sm:p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between border-b border-neutral-300 pb-2">
            <div className="flex items-center gap-2">
              <Lock size={20} className="text-[#FF5C8A]" strokeWidth={2.5} />
              <h3 className="font-display font-black text-sm uppercase tracking-wide text-[#121212]">
                6. PIN Supervisor (Void & Refund)
              </h3>
            </div>
            <span className="text-[10px] font-mono-code font-bold uppercase bg-[#FFEA00] text-[#121212] px-2 py-0.5 rounded border border-[#121212]">
              Khusus Owner
            </span>
          </div>

          <p className="text-xs text-neutral-600">
            PIN 4-6 digit digunakan saat kasir ingin melakukan Void pesanan belum dibayar atau Refund pesanan lunas.
            Hanya Owner yang dapat mengubah PIN ini.
          </p>

          <div>
            {canChangePin ? (
              <Button
                type="button"
                variant="coral"
                onClick={() => setIsPinModalOpen(true)}
                leftIcon={<ShieldCheck size={16} />}
              >
                Ubah PIN Supervisor
              </Button>
            ) : (
              <p className="text-xs font-bold text-neutral-500 italic">
                Akses terbatas: Anda login sebagai {user?.role}. Hanya akun Owner yang dapat mengubah PIN.
              </p>
            )}
          </div>
        </div>

        {/* Submit Form Button */}
        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            disabled={isSaving}
            className="font-black"
          >
            {isSaving ? 'Menyimpan Pengaturan...' : 'Simpan Semua Pengaturan'}
          </Button>
        </div>
      </form>

      {/* Change PIN Modal */}
      <Modal
        isOpen={isPinModalOpen}
        onClose={() => setIsPinModalOpen(false)}
        title="Ubah PIN Supervisor"
        subtitle="PIN ini dirahasiakan dari staff kasir untuk otorisasi void & refund."
        maxWidth="md"
      >
        <div className="flex flex-col gap-3.5">
          <Input
            label="Password Akun Owner"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Masukkan password akun Anda saat ini"
          />

          <Input
            label="PIN Baru (4-6 Digit)"
            type="password"
            maxLength={6}
            required
            value={newPin}
            onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
            placeholder="Contoh: 123456"
          />

          <Input
            label="Ulangi PIN Baru"
            type="password"
            maxLength={6}
            required
            value={confirmPin}
            onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
            placeholder="Ketik ulang PIN baru"
          />

          {pinError && (
            <p className="text-xs font-bold text-[#BA1A1A]">
              ⚠️ {pinError}
            </p>
          )}

          {pinSuccess && (
            <p className="text-xs font-bold text-green-700">
              ✓ {pinSuccess}
            </p>
          )}

          <div className="flex gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsPinModalOpen(false)}
              className="flex-1"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="coral"
              onClick={handleChangePin}
              className="flex-1 font-black"
              disabled={isSubmittingPin}
            >
              {isSubmittingPin ? 'Memverifikasi...' : 'Ganti PIN Sekarang'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
