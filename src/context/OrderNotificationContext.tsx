/**
 * NGASIRAN POS - Order Notification Context & Polling Service
 * Listens for new incoming customer orders (especially QR table orders).
 * Triggers audio chime, native browser push notification, and in-app popup banner.
 */

import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { Order } from '../types';
import { notificationSound } from '../lib/notificationSound';
import { formatRupiah } from '../lib/currency';
import { Bell, ArrowRight, X, Volume2, Sparkles, Utensils } from 'lucide-react';
import { useAuth } from './AuthContext';

export interface OrderAlert {
  id: string;
  nomor_struk: string;
  nomor_meja?: string;
  nama_pelanggan?: string;
  total: number;
  item_count: number;
  sumber: 'kasir' | 'qr_customer';
  waktu: string;
}

interface OrderNotificationContextValue {
  activeAlert: OrderAlert | null;
  dismissAlert: () => void;
  playTestChime: () => void;
  requestPermission: () => Promise<void>;
  hasNotificationPermission: boolean;
}

const OrderNotificationContext = createContext<OrderNotificationContextValue>({
  activeAlert: null,
  dismissAlert: () => {},
  playTestChime: () => {},
  requestPermission: async () => {},
  hasNotificationPermission: false,
});

export const useOrderNotification = () => useContext(OrderNotificationContext);

export const OrderNotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeAlert, setActiveAlert] = useState<OrderAlert | null>(null);
  const [hasNotificationPermission, setHasNotificationPermission] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission === 'granted';
    }
    return false;
  });

  const knownOrderIdsRef = useRef<Set<string>>(new Set());
  const isInitializedRef = useRef<boolean>(false);
  const isPollingRef = useRef<boolean>(false);

  // Dismiss notification popup
  const dismissAlert = useCallback(() => {
    setActiveAlert(null);
  }, []);

  const playTestChime = useCallback(() => {
    notificationSound.playOrderChime();
  }, []);

  const requestPermission = useCallback(async () => {
    const res = await notificationSound.requestPermission();
    setHasNotificationPermission(res === 'granted');
    if (res === 'granted') {
      notificationSound.showSystemNotification('🔔 Notifikasi Kasir Aktif!', {
        body: 'Anda akan menerima pemberitahuan setiap kali ada pesanan baru dari pelanggan.',
      });
    }
  }, []);

  // Poll orders
  const checkNewOrders = useCallback(async () => {
    if (!user || isPollingRef.current) return;
    isPollingRef.current = true;

    try {
      const res = await apiRequest('get_orders');
      if (res.ok && res.data?.orders && Array.isArray(res.data.orders)) {
        const orders: Order[] = res.data.orders;

        // On first run, record all existing order IDs without sounding alarms
        if (!isInitializedRef.current) {
          orders.forEach((o) => knownOrderIdsRef.current.add(o.id));
          isInitializedRef.current = true;
          isPollingRef.current = false;
          return;
        }

        // Find genuinely new orders
        const newOrders = orders.filter((o) => !knownOrderIdsRef.current.has(o.id));

        if (newOrders.length > 0) {
          // Register all new IDs
          newOrders.forEach((o) => knownOrderIdsRef.current.add(o.id));

          // Highlight the most recent new order
          const latest = newOrders[newOrders.length - 1];
          const isFromQr = latest.sumber === 'qr_customer';

          // Trigger sound and vibration
          notificationSound.playOrderChime();

          // Trigger native system browser notification
          const title = isFromQr
            ? `🔔 Pesanan Baru Meja ${latest.nomor_meja || '-'}!`
            : `🔔 Pesanan Baru #${latest.nomor_struk}`;

          const body = `${latest.nama_pelanggan ? `${latest.nama_pelanggan} • ` : ''}${latest.items?.length || 1} Item • ${formatRupiah(latest.total)}`;

          notificationSound.showSystemNotification(title, {
            body,
            tag: `order-${latest.id}`,
          });

          // Set in-app alert banner
          setActiveAlert({
            id: latest.id,
            nomor_struk: latest.nomor_struk,
            nomor_meja: latest.nomor_meja,
            nama_pelanggan: latest.nama_pelanggan,
            total: latest.total,
            item_count: latest.items?.length || 1,
            sumber: latest.sumber,
            waktu: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
          });
        }
      }
    } catch (e) {
      console.warn('Poll orders failed', e);
    } finally {
      isPollingRef.current = false;
    }
  }, [user]);

  // Periodic polling every 7 seconds when logged in
  useEffect(() => {
    if (!user) return;

    // Check immediately
    checkNewOrders();

    const interval = setInterval(() => {
      checkNewOrders();
    }, 7000);

    // Also check when tab becomes visible again
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkNewOrders();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Instant cross-tab sync when testing QR order on the same device/browser
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'ngasiran_last_order_event' || e.key === 'ngasiran_orders') {
        checkNewOrders();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [user, checkNewOrders]);

  // Auto-dismiss alert after 12 seconds
  useEffect(() => {
    if (!activeAlert) return;
    const timer = setTimeout(() => {
      setActiveAlert(null);
    }, 12000);
    return () => clearTimeout(timer);
  }, [activeAlert]);

  return (
    <OrderNotificationContext.Provider
      value={{
        activeAlert,
        dismissAlert,
        playTestChime,
        requestPermission,
        hasNotificationPermission,
      }}
    >
      {children}

      {/* IN-APP FLOATING ALERT BANNER (NEO-BRUTALIST KINETIC POS) */}
      {activeAlert && (
        <div className="fixed top-3 inset-x-3 sm:top-5 sm:right-5 sm:left-auto sm:max-w-md z-50 animate-in slide-in-from-top-4 duration-200">
          <div className="bg-[#FFE600] border-[3px] border-[#111111] rounded-[8px] p-3.5 shadow-[5px_5px_0_#111111] flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-[5px] bg-[#2563EB] text-white border border-[#111111] flex items-center justify-center shrink-0 animate-bounce">
                  <Bell size={18} strokeWidth={2.5} />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-display font-black text-xs uppercase text-[#111111]">
                      {activeAlert.sumber === 'qr_customer' ? 'Pesanan Mandiri QR Meja' : 'Pesanan Baru Masuk'}
                    </span>
                    <span className="text-[9px] font-mono font-bold bg-[#111111] text-[#FFE600] px-1.5 py-0.2 rounded">
                      #{activeAlert.nomor_struk}
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-neutral-800">
                    {activeAlert.nomor_meja ? `Meja ${activeAlert.nomor_meja}` : 'Take Away'}
                    {activeAlert.nama_pelanggan ? ` • ${activeAlert.nama_pelanggan}` : ''}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={dismissAlert}
                className="w-6 h-6 rounded bg-white hover:bg-neutral-100 border border-[#111111] flex items-center justify-center text-[#111111] cursor-pointer"
                title="Tutup pemberitahuan"
              >
                <X size={14} strokeWidth={2.5} />
              </button>
            </div>

            <div className="bg-white rounded-[6px] border-[1.5px] border-[#111111] p-2 flex items-center justify-between text-xs">
              <span className="font-bold text-neutral-600">
                {activeAlert.item_count} Item Pesanan
              </span>
              <span className="font-display font-black text-[#2563EB]">
                {formatRupiah(activeAlert.total)}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2 pt-0.5">
              <button
                type="button"
                onClick={dismissAlert}
                className="px-2.5 py-1 text-xs font-bold text-neutral-700 hover:text-[#111111] cursor-pointer"
              >
                Nanti
              </button>
              <button
                type="button"
                onClick={() => {
                  dismissAlert();
                  navigate('/orders');
                }}
                className="px-3 py-1.5 rounded-[5px] bg-[#111111] hover:bg-neutral-800 text-[#FFE600] font-display font-black text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-[2px_2px_0_#FFFFFF] active:translate-x-0.5 active:translate-y-0.5"
              >
                <span>Buka Pesanan</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </OrderNotificationContext.Provider>
  );
};
