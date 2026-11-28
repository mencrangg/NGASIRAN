/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Keypad Component for Touch-First Cashier POS
 */

import React from 'react';
import { Delete } from 'lucide-react';
import { formatRupiah } from '../../lib/currency';

export interface KeypadProps {
  value: string;
  onChange: (val: string) => void;
  onExactAmount?: () => void;
  exactAmountLabel?: string;
  totalAmount?: number;
  presets?: number[];
  className?: string;
}

export const Keypad: React.FC<KeypadProps> = ({
  value,
  onChange,
  onExactAmount,
  exactAmountLabel = 'Uang Pas',
  totalAmount,
  presets = [20000, 50000, 100000],
  className = '',
}) => {
  const handleDigit = (digit: string) => {
    if (value === '0' && digit !== '00' && digit !== '000') {
      onChange(digit);
    } else {
      // Limit to 9 digits (Rp 999.999.999)
      if (value.length < 10) {
        onChange(value + digit);
      }
    }
  };

  const handleBackspace = () => {
    if (value.length <= 1) {
      onChange('');
    } else {
      onChange(value.slice(0, -1));
    }
  };

  const handleClear = () => {
    onChange('');
  };

  const handlePreset = (amount: number) => {
    onChange(String(amount));
  };

  return (
    <div className={`flex flex-col gap-2.5 ${className}`}>
      {/* Quick Amount Presets */}
      <div className="grid grid-cols-4 gap-2">
        {onExactAmount && totalAmount ? (
          <button
            type="button"
            onClick={onExactAmount}
            className="h-11 bg-[#A3E635] text-[#121212] hover:bg-[#86EFAC] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] font-display font-extrabold text-xs uppercase tracking-wide flex items-center justify-center cursor-pointer transition-all"
          >
            {exactAmountLabel}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleClear}
            className="h-11 bg-neutral-200 text-[#121212] hover:bg-neutral-300 rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] font-display font-bold text-xs uppercase tracking-wide flex items-center justify-center cursor-pointer transition-all"
          >
            Hapus
          </button>
        )}

        {presets.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => handlePreset(preset)}
            className="h-11 bg-white hover:bg-neutral-100 text-[#121212] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] font-display font-bold text-xs tracking-tight flex items-center justify-center cursor-pointer transition-all tabular-nums"
          >
            {preset >= 1000 ? `${preset / 1000}k` : formatRupiah(preset)}
          </button>
        ))}
      </div>

      {/* Main Numeric Grid */}
      <div className="grid grid-cols-3 gap-2 bg-[#FFF8E7] p-2 rounded-[12px] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212]">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => handleDigit(digit)}
            className="h-14 bg-white hover:bg-[#FEF9C3] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212] font-display font-black text-2xl text-[#121212] flex items-center justify-center cursor-pointer transition-all select-none"
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          onClick={() => handleDigit('000')}
          className="h-14 bg-white hover:bg-[#FEF9C3] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212] font-display font-black text-lg text-[#121212] flex items-center justify-center cursor-pointer transition-all select-none"
        >
          000
        </button>

        <button
          type="button"
          onClick={() => handleDigit('0')}
          className="h-14 bg-white hover:bg-[#FEF9C3] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212] font-display font-black text-2xl text-[#121212] flex items-center justify-center cursor-pointer transition-all select-none"
        >
          0
        </button>

        <button
          type="button"
          onClick={handleBackspace}
          className="h-14 bg-[#FF5C8A] hover:bg-[#F43F5E] rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212] text-[#121212] flex items-center justify-center cursor-pointer transition-all select-none"
          aria-label="Hapus satu angka"
        >
          <Delete size={22} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
};
