/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * NGASIRAN Main Application Entry Point with React Router and Auth Provider
 * Supports Phase 1 POS & Phase 2 Stok + Public QR Customer Self-Order
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OrderNotificationProvider } from './context/OrderNotificationContext';
import { AppLayout } from './components/layout/AppLayout';
import { Login } from './pages/Login';
import { Landing } from './pages/Landing';
import { Kasir } from './pages/Kasir';
import { Orders } from './pages/Orders';
import { Stok } from './pages/Stok';
import { QrCustomer } from './pages/QrCustomer';
import { QrMeja } from './pages/QrMeja';
import { MenuManagement } from './pages/MenuManagement';
import { Settings } from './pages/Settings';
import { Lainnya } from './pages/Lainnya';
import { Rekap } from './pages/Rekap';
import { StaffManagement } from './pages/StaffManagement';
import { JadwalShift } from './pages/JadwalShift';
import { ChecklistOperasional } from './pages/ChecklistOperasional';
import { Chatbot } from './pages/Chatbot';
import { Promethee } from './pages/Promethee';

const AppRoutes: React.FC = () => {
  const { user, isLoading, canManageSettings } = useAuth();
  const location = useLocation();

  // Public route: /order (QR customer table ordering does NOT require staff login)
  if (location.pathname === '/order') {
    return <QrCustomer />;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FFFDF5] flex flex-col items-center justify-center p-4">
        <div className="w-14 h-14 bg-[#FFEA00] rounded-[8px] border-[3px] border-[#111111] shadow-[2px_2px_0_#111111] flex items-center justify-center animate-pulse">
          <img src="/logo-192.png" alt="" className="w-full h-full object-cover rounded-[inherit]" />
        </div>
        <p className="font-display font-black text-xs uppercase tracking-wider text-[#111111] mt-3">
          Memuat NGASIRAN POS...
        </p>
      </div>
    );
  }

  if (!user) {
    if (location.pathname === '/login') return <Login />;
    return <Landing />;
  }

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Kasir />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/stok" element={<Stok />} />
        <Route path="/qr-meja" element={<QrMeja />} />
        <Route path="/menu" element={<MenuManagement />} />
        <Route path="/settings" element={canManageSettings ? <Settings /> : <Navigate to="/lainnya" replace />} />
        <Route path="/rekap" element={<Rekap />} />
        <Route path="/staff" element={<StaffManagement />} />
        <Route path="/jadwal" element={<JadwalShift />} />
        <Route path="/checklist" element={<ChecklistOperasional />} />
        <Route path="/chatbot" element={canManageSettings ? <Chatbot /> : <Navigate to="/lainnya" replace />} />
        <Route path="/promethee" element={canManageSettings ? <Promethee /> : <Navigate to="/lainnya" replace />} />
        <Route path="/lainnya" element={<Lainnya />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OrderNotificationProvider>
          <AppRoutes />
        </OrderNotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
