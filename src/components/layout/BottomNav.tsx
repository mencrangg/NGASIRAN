/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Link, useLocation } from 'react-router-dom';
import { Store, ReceiptText, Boxes, ChartColumnIncreasing, LayoutGrid } from 'lucide-react';

const tabs = [
  { path: '/', label: 'Kasir', icon: Store },
  { path: '/orders', label: 'Pesanan', icon: ReceiptText },
  { path: '/stok', label: 'Stok', icon: Boxes },
  { path: '/rekap', label: 'Rekap', icon: ChartColumnIncreasing },
  { path: '/lainnya', label: 'Lainnya', icon: LayoutGrid },
];

export function BottomNav() {
  const { pathname } = useLocation();
  const page = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  // Other authenticated routes are the tools reached through Lainnya.
  const section = tabs.find(tab => tab.path === page)?.path ?? '/lainnya';

  return (
    <nav aria-label="Navigasi utama" className="counter-nav">
      {tabs.map(({ path, label, icon: Icon }) => (
        <Link
          key={path}
          to={path}
          aria-current={path === section ? (path === page ? 'page' : 'location') : undefined}
        >
          <Icon aria-hidden="true" size={20} strokeWidth={1.9} />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
