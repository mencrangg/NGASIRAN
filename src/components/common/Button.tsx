/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Kinetic Button Component
 */

import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'cobalt' | 'coral' | 'lime' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  ...props
}) => {
  // Neo-Brutalist style mappings
  const variantStyles = {
    // Daffodil Yellow #FFEA00, 2.5px border, 4px hard shadow
    primary:
      'bg-[#FFEA00] text-[#121212] hover:bg-[#FDD800] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212]',
    // White Card, 2px border, 3px hard shadow
    secondary:
      'bg-white text-[#121212] hover:bg-neutral-50 border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212]',
    // Cobalt #2563EB, white text, 2.5px border, 4px shadow
    cobalt:
      'bg-[#2563EB] text-white hover:bg-[#1D4ED8] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212]',
    // Hot Coral #FF5C8A (void / destructive), 2.5px border, 4px shadow
    coral:
      'bg-[#FF5C8A] text-[#121212] hover:bg-[#F43F5E] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212]',
    // Lime #A3E635 (success / paid), 2.5px border, 4px shadow
    lime:
      'bg-[#A3E635] text-[#121212] hover:bg-[#86EFAC] border-[2.5px] border-[#121212] shadow-[1px_1px_0_#121212] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#121212]',
    // Ghost
    ghost:
      'bg-transparent text-[#121212] hover:bg-neutral-200/60 border-[2px] border-transparent hover:border-[#121212] active:translate-x-[1px] active:translate-y-[1px]',
  };

  const sizeStyles = {
    sm: 'h-9 px-3 text-xs font-bold tracking-wide uppercase',
    md: 'h-11 px-4 text-sm font-bold tracking-wider uppercase',
    lg: 'h-14 px-6 text-base font-extrabold tracking-wider uppercase',
    icon: 'h-11 w-11 p-0 flex items-center justify-center',
  };

  const disabledStyles = disabled
    ? 'opacity-40 cursor-not-allowed pointer-events-none grayscale'
    : 'cursor-pointer';

  return (
    <button
      disabled={disabled}
      className={`font-display select-none rounded-[10px] transition-all duration-75 inline-flex items-center justify-center gap-2 font-bold whitespace-nowrap min-h-[44px] ${
        fullWidth ? 'w-full' : ''
      } ${variantStyles[variant]} ${sizeStyles[size]} ${disabledStyles} ${className}`}
      {...props}
    >
      {leftIcon && <span className="shrink-0">{leftIcon}</span>}
      <span>{children}</span>
      {rightIcon && <span className="shrink-0">{rightIcon}</span>}
    </button>
  );
};
