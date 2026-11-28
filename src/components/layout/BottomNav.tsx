/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Neo-Brutalist 5-Tab Bottom Navigation Bar
 */

import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ShoppingCart, ClipboardList, Boxes, BarChart3, MoreHorizontal } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const { pathname } = useLocation();
  const morePaths = ['/menu', '/settings', '/qr-meja', '/staff', '/jadwal', '/checklist', '/chatbot'];
  const tabs = [
    { label: 'KASIR', path: '/', icon: ShoppingCart },
    { label: 'ORDER', path: '/orders', icon: ClipboardList },
    { label: 'STOK', path: '/stok', icon: Boxes },
    { label: 'REKAP', path: '/rekap', icon: BarChart3 },
    { label: 'LAINNYA', path: '/lainnya', icon: MoreHorizontal },
  ];

  return (
    <nav aria-label="Navigasi utama" className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-[#121212] bg-[#FFF8E7]/95 px-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_0_rgba(18,18,18,0.06)] backdrop-blur-md select-none">
      <div className="mx-auto grid h-16 max-w-3xl grid-cols-5 items-center gap-1 sm:gap-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.label}
              to={tab.path}
              aria-current={tab.path === '/lainnya' && morePaths.includes(pathname) ? 'page' : undefined}
              className={({ isActive }) =>
                `flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-1 rounded-[12px] border-2 transition-colors motion-reduce:transition-none ${
                  isActive || (tab.path === '/lainnya' && morePaths.includes(pathname))
                    ? 'border-[#121212] bg-[#FFEA00] text-[#121212] shadow-[1px_1px_0_#121212] font-black'
                    : 'border-transparent text-neutral-600 hover:border-[#121212]/20 hover:bg-white font-bold'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    size={20}
                    strokeWidth={isActive || (tab.path === '/lainnya' && morePaths.includes(pathname)) ? 2.6 : 2.1}
                    className="shrink-0"
                  />
                  <span className="font-display text-[9px] sm:text-[10px] tracking-wide uppercase leading-none">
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
