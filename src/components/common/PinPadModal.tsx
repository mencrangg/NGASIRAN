/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Secure PIN Pad Modal for Void / Refund Authorization
 * Features masked PIN digits, big keypad, countdown lockout, and required reason input.
 */

import React, { useState, useEffect } from 'react';
import { ShieldAlert, Lock, Delete } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { apiRequest } from '../../api/client';

export interface PinPadModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  actionType: 'void' | 'refund';
  orderTotal?: number;
  onSuccess: (pin: string, reason: string) => Promise<void> | void;
}

export const PinPadModal: React.FC<PinPadModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  actionType,
  orderTotal = 0,
  onSuccess,
}) => {
  const [pin, setPin] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [lockoutSeconds, setLockoutSeconds] = useState<number>(0);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setReason('');
      setError('');
      setIsSubmitting(false);
    }
  }, [isOpen]);

  // Countdown timer for lockout
  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [lockoutSeconds]);

  const handleDigit = (digit: string) => {
    if (lockoutSeconds > 0) return;
    if (pin.length < 6) {
      setPin((prev) => prev + digit);
      setError('');
    }
  };

  const handleBackspace = () => {
    if (lockoutSeconds > 0) return;
    setPin((prev) => prev.slice(0, -1));
    setError('');
  };

  const handleClear = () => {
    setPin('');
    setError('');
  };

  const handleSubmit = async () => {
    if (!reason.trim()) {
      setError('Alasan pembatalan/pengembalian wajib diisi.');
      return;
    }
    if (pin.length < 4) {
      setError('Masukkan minimal 4 digit PIN Supervisor.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      // Verify PIN via backend API
      const res = await apiRequest('verify_pin', { pin });
      if (!res.ok) {
        if (res.error?.includes('terkunci')) {
          setLockoutSeconds(60);
        }
        setError(res.error || 'PIN tidak valid');
        setPin('');
        setIsSubmitting(false);
        return;
      }

      await onSuccess(pin, reason.trim());
      onClose();
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan sistem');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      maxWidth="md"
    >
      <div className="flex flex-col gap-4">
        {/* Warning Banner */}
        <div className="bg-[#FFF1F2] border-[2px] border-[#FF5C8A] p-3 rounded-[10px] flex items-start gap-2.5">
          <ShieldAlert className="text-[#FF5C8A] shrink-0 mt-0.5" size={20} />
          <div className="text-xs text-[#121212]">
            <p className="font-bold uppercase tracking-wide">
              Otorisasi Supervisor Diperlukan
            </p>
            <p className="text-neutral-700 mt-0.5">
              Tindakan {actionType.toUpperCase()} akan mengembalikan stok barang ke inventaris dan dicatat permanen di audit log.
            </p>
          </div>
        </div>

        {/* Reason Field */}
        <div>
          <label className="font-display text-xs font-bold uppercase tracking-wider text-[#121212] block mb-1">
            Alasan {actionType === 'void' ? 'Void' : 'Refund'} <span className="text-[#FF5C8A]">*Wajib</span>
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Contoh: Pelanggan salah pesan / Batal meja"
            className="w-full h-11 px-3 bg-white text-[#121212] text-sm rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] outline-none focus:bg-[#FEF9C3]"
          />
        </div>

        {/* Masked PIN Indicator */}
        <div className="bg-white border-[2.5px] border-[#121212] rounded-[12px] p-4 text-center shadow-[1px_1px_0_#121212]">
          <p className="text-xs font-bold uppercase tracking-widest text-neutral-600 mb-2 flex items-center justify-center gap-1.5">
            <Lock size={14} />
            <span>Masukkan PIN Supervisor (4-6 Digit)</span>
          </p>

          <div className="flex items-center justify-center gap-3 my-2">
            {[0, 1, 2, 3, 4, 5].map((index) => {
              const isFilled = index < pin.length;
              return (
                <div
                  key={index}
                  className={`w-5 h-5 rounded-full border-[2.5px] border-[#121212] transition-all duration-100 ${
                    isFilled ? 'bg-[#121212] scale-110' : 'bg-neutral-100'
                  }`}
                />
              );
            })}
          </div>

          {error && (
            <p className="text-xs font-bold text-[#BA1A1A] mt-2 animate-bounce">
              ⚠️ {error}
            </p>
          )}

          {lockoutSeconds > 0 && (
            <p className="text-xs font-black text-[#BA1A1A] mt-2">
              🔒 Terkunci sementara! Coba lagi dalam {lockoutSeconds} detik.
            </p>
          )}
        </div>

        {/* Tactile Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={lockoutSeconds > 0 || isSubmitting}
              onClick={() => handleDigit(digit)}
              className="h-12 bg-white hover:bg-[#FEF9C3] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] font-display font-black text-xl text-[#121212] flex items-center justify-center cursor-pointer transition-all select-none disabled:opacity-40"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            disabled={lockoutSeconds > 0 || isSubmitting}
            onClick={handleClear}
            className="h-12 bg-neutral-200 hover:bg-neutral-300 rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] font-display font-bold text-xs uppercase tracking-wide text-[#121212] flex items-center justify-center cursor-pointer transition-all disabled:opacity-40"
          >
            Bersih
          </button>

          <button
            type="button"
            disabled={lockoutSeconds > 0 || isSubmitting}
            onClick={() => handleDigit('0')}
            className="h-12 bg-white hover:bg-[#FEF9C3] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] font-display font-black text-xl text-[#121212] flex items-center justify-center cursor-pointer transition-all select-none disabled:opacity-40"
          >
            0
          </button>

          <button
            type="button"
            disabled={lockoutSeconds > 0 || isSubmitting}
            onClick={handleBackspace}
            className="h-12 bg-[#FF5C8A] hover:bg-[#F43F5E] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] text-[#121212] flex items-center justify-center cursor-pointer transition-all disabled:opacity-40"
            aria-label="Hapus"
          >
            <Delete size={20} strokeWidth={2.5} />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2.5 mt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            className="flex-1"
            disabled={isSubmitting}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="coral"
            onClick={handleSubmit}
            className="flex-1"
            disabled={lockoutSeconds > 0 || isSubmitting || pin.length < 4}
          >
            {isSubmitting ? 'Memproses...' : `Konfirmasi ${actionType.toUpperCase()}`}
          </Button>
        </div>
      </div>
    </Modal>
  );
};
