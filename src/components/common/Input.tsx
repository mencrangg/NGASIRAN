/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Input Component
 */

import React, { forwardRef, useId } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightIcon, className = '', id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <div className="w-full flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="font-display text-sm font-bold text-[#121212] flex items-center justify-between">
            <span>{label}</span>
            {props.required && <span className="text-xs text-neutral-600">Wajib</span>}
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
            aria-invalid={error ? true : undefined}
            aria-describedby={error || hint ? inputId + '-help' : undefined}
            ref={ref}
            className={`w-full h-12 bg-white text-[#121212] placeholder:text-neutral-500 font-medium text-sm rounded-lg border border-neutral-500 transition-colors focus:bg-[#fffdf5] ${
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
          <p id={inputId + '-help'} className="text-xs font-medium text-neutral-600">{hint}</p>
        )}
        {error && (
          <p id={inputId + '-help'} className="text-xs font-bold text-[#BA1A1A] flex items-center gap-1">
            <span>⚠️</span> {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
