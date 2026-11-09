/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Badge & Sticker Component
 */

import React from 'react';

export interface BadgeProps {
  children: React.ReactNode;
  variant?: 'yellow' | 'lime' | 'coral' | 'cobalt' | 'ink' | 'white' | 'gray';
  size?: 'sm' | 'md';
  pill?: boolean;
  className?: string;
  icon?: React.ReactNode;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'yellow',
  size = 'md',
  pill = true,
  className = '',
  icon,
}) => {
  const variantStyles = {
    yellow: 'bg-[#FFE600] text-[#111111] border-[#111111]',
    lime: 'bg-[#A3E635] text-[#111111] border-[#111111]',
    coral: 'bg-[#FF5C8A] text-[#111111] border-[#111111]',
    cobalt: 'bg-[#2563EB] text-white border-[#111111]',
    ink: 'bg-[#111111] text-[#FFE600] border-[#111111]',
    white: 'bg-white text-[#111111] border-[#111111]',
    gray: 'bg-neutral-200 text-[#111111] border-[#111111]',
  };

  const sizeStyles = {
    sm: 'text-[10px] py-0.5 px-2 font-bold tracking-wider',
    md: 'text-xs py-1 px-3 font-extrabold tracking-wider',
  };

  const shapeClass = pill ? 'rounded-full' : 'rounded-[4px]';

  return (
    <span
      className={`font-display inline-flex items-center gap-1 uppercase select-none border-[2px] shadow-[2px_2px_0_#111111] ${shapeClass} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
