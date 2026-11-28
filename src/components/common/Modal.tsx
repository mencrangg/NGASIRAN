/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist Modal & BottomSheet Component
 */

import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  asBottomSheetOnMobile?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 'md',
  asBottomSheetOnMobile = true,
}) => {
  const titleId = useId();
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const widthClasses = {
    sm: 'sm:max-w-sm',
    md: 'sm:max-w-md',
    lg: 'sm:max-w-lg',
    xl: 'sm:max-w-xl',
    '2xl': 'sm:max-w-2xl',
    full: 'sm:max-w-4xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60">
      {/* Click outside to close */}
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      {/* Modal Dialog Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative z-10 w-full bg-[#FFF8E7] border-[2px] border-[#121212] shadow-[1px_2px_0_#121212] flex flex-col max-h-[92vh] sm:max-h-[88vh] ${
          asBottomSheetOnMobile
            ? 'rounded-t-[16px] sm:rounded-[12px]'
            : 'rounded-[12px]'
        } ${widthClasses[maxWidth]} overflow-hidden animate-in fade-in zoom-in-95 duration-100`}
      >
        {/* Mobile Handle */}
        {asBottomSheetOnMobile && (
          <div className="w-full pt-2.5 pb-1 flex justify-center sm:hidden">
            <div className="w-12 h-1.5 bg-[#121212] rounded-full" />
          </div>
        )}

        {/* Header */}
        <div className="px-5 py-4 border-b border-[#706c60] bg-[#fffdf7] flex items-center justify-between gap-3">
          <div>
            <h3 id={titleId} className="font-display font-bold text-xl tracking-tight text-[#121212]">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs font-medium text-neutral-600 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 w-10 h-10 rounded-[10px] border-[2px] border-[#121212] bg-white hover:bg-neutral-100 active:translate-x-[1px] active:translate-y-[1px] shadow-[1px_1px_0_#121212] flex items-center justify-center cursor-pointer transition-all"
            aria-label="Tutup"
          >
            <X size={20} strokeWidth={2.5} />
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="px-5 py-3.5 border-t-[2.5px] border-[#121212] bg-white flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
