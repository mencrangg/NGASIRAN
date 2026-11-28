/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Input Component
 */

import React, { forwardRef } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightIcon, className = '', id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="font-display text-xs font-bold uppercase tracking-wider text-[#121212] flex items-center justify-between">
            <span>{label}</span>
            {props.required && <span className="text-[#FF5C8A] font-bold">*Wajib</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-3.5 text-[#121212] pointer-events-none shrink-0">
              {leftIcon}
            </span>
          )}
          <input
            id={inputId}
            ref={ref}
            className={`w-full h-12 bg-white text-[#121212] placeholder:text-neutral-400 font-medium text-sm rounded-[10px] border-[2px] border-[#121212] shadow-[1px_1px_0_#121212] transition-all outline-none focus:bg-[#FEF9C3] focus:shadow-[1px_1px_0_#121212] focus:ring-0 ${
              leftIcon ? 'pl-10' : 'pl-3.5'
            } ${rightIcon ? 'pr-10' : 'pr-3.5'} ${
              error ? 'border-[#BA1A1A] bg-red-50/50' : ''
            } ${className}`}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-3.5 text-[#121212] shrink-0">
              {rightIcon}
            </span>
          )}
        </div>
        {hint && !error && (
          <p className="text-[11px] font-medium text-neutral-600">{hint}</p>
        )}
        {error && (
          <p className="text-[11px] font-bold text-[#BA1A1A] flex items-center gap-1">
            <span>⚠️</span> {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
