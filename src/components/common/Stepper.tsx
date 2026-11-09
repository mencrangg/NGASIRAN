/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Stepper Component
 */

import React from 'react';
import { Minus, Plus } from 'lucide-react';

export interface StepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (val: number) => void;
  className?: string;
  size?: 'sm' | 'md';
}

export const Stepper: React.FC<StepperProps> = ({
  value,
  min = 1,
  max = 999,
  onChange,
  className = '',
  size = 'md',
}) => {
  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (value > min) onChange(value - 1);
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (value < max) onChange(value + 1);
  };

  const buttonSize = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const touchSize = 'min-w-[44px] min-h-[44px]';

  return (
    <div
      className={`inline-flex items-center gap-1.5 select-none ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        disabled={value <= min}
        onClick={handleDecrement}
        className={`${touchSize} flex items-center justify-center p-0.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed`}
        aria-label="Kurang satu"
      >
        <span
          className={`${buttonSize} bg-white text-[#111111] hover:bg-neutral-100 rounded-[5px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_#111111] flex items-center justify-center transition-all`}
        >
          <Minus size={16} strokeWidth={3} />
        </span>
      </button>

      <span className="font-display font-extrabold text-sm min-w-[28px] text-center tabular-nums text-[#111111]">
        {value}
      </span>

      <button
        type="button"
        disabled={value >= max}
        onClick={handleIncrement}
        className={`${touchSize} flex items-center justify-center p-0.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed`}
        aria-label="Tambah satu"
      >
        <span
          className={`${buttonSize} bg-[#FFE600] text-[#111111] hover:bg-[#FDD800] rounded-[5px] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_#111111] flex items-center justify-center transition-all`}
        >
          <Plus size={16} strokeWidth={3} />
        </span>
      </button>
    </div>
  );
};
