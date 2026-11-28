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
  const variantStyles = {
    primary: 'border-[#121212] bg-[#FFEA00] text-[#121212] hover:bg-[#ffef53]',
    secondary: 'border-neutral-500 bg-white text-[#121212] hover:bg-[#FFF8E7]',
    cobalt: 'border-[#1848aa] bg-[#2057ca] text-white hover:bg-[#16439f]',
    coral: 'border-[#ae3053] bg-[#fff0f3] text-[#922447] hover:bg-[#ffd8e1]',
    lime: 'border-[#38663b] bg-[#dff5c8] text-[#234d24] hover:bg-[#caedaa]',
    ghost: 'border-transparent bg-transparent hover:bg-neutral-100',
  };

  const sizeStyles = {
    sm: 'min-h-10 px-3 py-1.5 text-xs',
    md: 'min-h-11 px-4 py-2 text-sm',
    lg: 'min-h-12 px-5 py-2.5 text-base',
    icon: 'h-11 w-11 p-0',
  };

  const disabledStyles = disabled
    ? 'opacity-40 cursor-not-allowed pointer-events-none grayscale'
    : 'cursor-pointer';

  return (
    <button
      disabled={disabled}
      className={`font-display select-none rounded-lg border shadow-[0_1px_0_#12121233] active:translate-y-px transition-colors inline-flex items-center justify-center gap-2 font-bold leading-tight text-center ${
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
