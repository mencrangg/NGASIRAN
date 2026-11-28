/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Interactive Filter Chip
 */

import React from 'react';

export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  activeColor?: 'cobalt' | 'yellow' | 'coral';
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
  const colors = {
    cobalt: 'bg-[#2057ca] text-white border-[#1848aa]',
    yellow: 'bg-[#FFEA00] text-[#121212] border-[#121212]',
    coral: 'bg-[#ffe0e8] text-[#832240] border-[#ae3053]',
  };
  const inactiveStyle = 'bg-white text-neutral-700 border-neutral-400 hover:border-neutral-800 hover:bg-[#fffaf0]';

  return (
    <button
      type="button"
      aria-pressed={active}
      className={`font-display inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-sm font-bold transition-colors select-none whitespace-nowrap min-h-[38px] cursor-pointer ${
        active ? colors[activeColor] : inactiveStyle
      } ${className}`}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{label}</span>
      {typeof count === 'number' && (
        <span
          className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full border-[1.5px] border-[#121212] font-mono-code font-bold ${
            active && activeColor === 'cobalt' ? 'bg-white text-[#121212]' : 'bg-[#121212] text-white'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
};
