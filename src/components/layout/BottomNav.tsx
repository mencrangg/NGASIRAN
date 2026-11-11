/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist 5-Tab Bottom Navigation Bar
 */

import React from 'react';
import { NavLink } from 'react-router-dom';
import { ShoppingCart, ClipboardList, Boxes, BarChart3, MoreHorizontal } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const tabs = [
    { label: 'KASIR', path: '/', icon: ShoppingCart },
    { label: 'ORDER', path: '/orders', icon: ClipboardList },
    { label: 'STOK', path: '/stok', icon: Boxes },
    { label: 'REKAP', path: '/rekap', icon: BarChart3 },
    { label: 'LAINNYA', path: '/lainnya', icon: MoreHorizontal },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 bg-[#FFFDF5] border-t-[2.5px] border-[#111111] select-none pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-2xl mx-auto grid grid-cols-5 h-16 items-center px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.label}
              to={tab.path}
              className={({ isActive }) =>
                `h-13 mx-0.5 rounded-[6px] flex flex-col items-center justify-center transition-all duration-75 min-h-[48px] cursor-pointer ${
                  isActive
                    ? 'bg-[#FFE600] text-[#111111] border-[2px] border-[#111111] shadow-[2px_2px_0_#111111] -translate-y-0.5 font-black'
                    : 'text-neutral-600 hover:text-[#111111] hover:bg-neutral-100 font-bold border-[2px] border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={20}
                    strokeWidth={isActive ? 2.8 : 2.2}
                    className="shrink-0"
                  />
                  <span className="font-display text-[10px] tracking-wider uppercase mt-0.5 leading-none">
                    {tab.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
