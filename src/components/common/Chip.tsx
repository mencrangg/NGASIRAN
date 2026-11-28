/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Interactive Filter Chip
 */

import React from 'react';

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  activeColor?: 'cobalt' | 'yellow';
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

export const Chip: React.FC<ChipProps> = ({
  active = false,
  activeColor = 'cobalt',
  label,
  count,
  icon,
  className = '',
  ...props
}) => {
  const activeStyle =
    activeColor === 'cobalt'
      ? 'bg-[#2563EB] text-white border-[#121212] shadow-[1px_1px_0_#121212] translate-x-[1px] translate-y-[1px]'
      : 'bg-[#FFEA00] text-[#121212] border-[#121212] shadow-[1px_1px_0_#121212] translate-x-[1px] translate-y-[1px]';

  const inactiveStyle =
    'bg-white text-[#121212] hover:bg-neutral-100 border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0_#121212]';

  return (
    <button
      type="button"
      className={`font-display inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-[2px] text-xs font-bold uppercase tracking-wider transition-all select-none whitespace-nowrap min-h-[38px] cursor-pointer ${
        active ? activeStyle : inactiveStyle
      } ${className}`}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{label}</span>
      {typeof count === 'number' && (
        <span
          className={`ml-1 text-[10px] px-1.5 py-0.2 rounded-full border-[1.5px] border-[#121212] font-mono-code font-bold ${
            active && activeColor === 'cobalt' ? 'bg-white text-[#121212]' : 'bg-[#121212] text-white'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
};
