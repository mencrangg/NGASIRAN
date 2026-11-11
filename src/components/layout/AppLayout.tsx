/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Main App Layout
 */

import React from 'react';
import { Header } from './Header';
import { BottomNav } from './BottomNav';

interface AppLayoutProps {
  children: React.ReactNode;
  businessName?: string;
  hideNav?: boolean;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  businessName,
  hideNav = false,
}) => {
  return (
    <div className="min-h-screen bg-[#FFFDF5] text-[#111111] flex flex-col antialiased">
      <Header businessName={businessName} />
      <main className={`flex-1 flex flex-col min-w-0 ${hideNav ? '' : 'pb-[calc(4rem+env(safe-area-inset-bottom))]'}`}>
        {children}
      </main>
      {!hideNav && <BottomNav />}
    </div>
  );
};
