/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Authentication Context & State for NGASIRAN
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, IS_MOCK_MODE } from '../api/client';
import { DEMO_USERS } from '../api/mock';
import { Tenant, User, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  tenant: Tenant | null;
  token: string | null;
  isLoading: boolean;
  isMockMode: boolean;
  login: (email: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  registerOwner: (name: string, email: string, password: string, tenantName: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  switchDemoUser: (role: UserRole) => Promise<void>;
  isOwner: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  canManageSettings: boolean;
  canChangePin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('ngasiran_auth_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    async function initAuth() {
      const savedToken = localStorage.getItem('ngasiran_auth_token');
      if (savedToken) {
        const res = await apiRequest('auth_verify_session', {}, savedToken);
        if (res.ok && res.data?.user) {
          setUser(res.data.user);
          setTenant(res.data.tenant);
          setToken(savedToken);
        } else {
          // If session expired or invalid in real API, clear
          if (!IS_MOCK_MODE) {
            localStorage.removeItem('ngasiran_auth_token');
            setToken(null);
          } else {
            // Auto-login to demo user 1 in mock mode if token fails
            setUser(DEMO_USERS[0]);
            setTenant({
              id: 'tenant-demo-01',
              code: 'NGASIR-KOP1',
              name: 'Kopi & Cerita Kemang',
              owner_email: 'owner@ngasiran.id',
              spreadsheet_id: 'sheet-demo',
              created_at: new Date().toISOString(),
            });
            setToken('mock-token-user-01');
            localStorage.setItem('ngasiran_auth_token', 'mock-token-user-01');
          }
        }
      } else if (IS_MOCK_MODE) {
        // In mock mode, pre-seed with default staff/owner for seamless instant experience
        const defaultUser = DEMO_USERS[0];
        setUser(defaultUser);
        setTenant({
          id: 'tenant-demo-01',
          code: 'NGASIR-KOP1',
          name: 'Kopi & Cerita Kemang',
          owner_email: 'owner@ngasiran.id',
          spreadsheet_id: 'sheet-demo',
          created_at: new Date().toISOString(),
        });
        const mockTok = `mock-token-${defaultUser.id}`;
        setToken(mockTok);
        localStorage.setItem('ngasiran_auth_token', mockTok);
      }
      setIsLoading(false);
    }
    initAuth();
  }, []);

  const login = async (email: string, password?: string) => {
    setIsLoading(true);
    const res = await apiRequest('auth_login', { email, password });
    setIsLoading(false);

    if (res.ok && res.data) {
      setUser(res.data.user);
      setTenant(res.data.tenant);
      setToken(res.data.token);
      localStorage.setItem('ngasiran_auth_token', res.data.token);
      return { success: true };
    }
    return { success: false, error: res.error || 'Login gagal' };
  };

  const registerOwner = async (name: string, email: string, password: string, tenantName: string) => {
    setIsLoading(true);
    const res = await apiRequest('auth_register_owner', { name, email, password, tenant_name: tenantName });
    setIsLoading(false);

    if (res.ok && res.data) {
      setUser(res.data.user);
      setTenant(res.data.tenant);
      setToken(res.data.token);
      localStorage.setItem('ngasiran_auth_token', res.data.token);
      return { success: true };
    }
    return { success: false, error: res.error || 'Registrasi gagal' };
  };

  const logout = () => {
    setUser(null);
    setTenant(null);
    setToken(null);
    localStorage.removeItem('ngasiran_auth_token');
  };

  const switchDemoUser = async (role: UserRole) => {
    const demo = DEMO_USERS.find((u) => u.role === role) || DEMO_USERS[0];
    await login(demo.email, 'password123');
  };

  const isOwner = user?.role === 'owner';
  const isAdmin = user?.role === 'admin' || isOwner;
  const isStaff = user?.role === 'staff';
  const canManageSettings = isOwner || user?.role === 'admin';
  const canChangePin = isOwner;

  return (
    <AuthContext.Provider
      value={{
        user,
        tenant,
        token,
        isLoading,
        isMockMode: IS_MOCK_MODE,
        login,
        registerOwner,
        logout,
        switchDemoUser,
        isOwner,
        isAdmin,
        isStaff,
        canManageSettings,
        canChangePin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
