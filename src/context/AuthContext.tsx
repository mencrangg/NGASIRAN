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
      // A session is valid only after an explicit login. Earlier builds auto-created mock tokens.
      if (IS_MOCK_MODE && !localStorage.getItem('ngasiran_mock_authenticated')) {
        localStorage.removeItem('ngasiran_auth_token');
        setToken(null);
        setIsLoading(false);
        return;
      }
      if (savedToken) {
        const res = await apiRequest('auth_verify_session', {}, savedToken);
        if (res.ok && res.data?.user) {
          setUser(res.data.user);
          setTenant(res.data.tenant);
          setToken(savedToken);
        } else {
          localStorage.removeItem('ngasiran_auth_token');
          setToken(null);
        }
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
      if (IS_MOCK_MODE) localStorage.setItem('ngasiran_mock_authenticated', 'true');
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
      if (IS_MOCK_MODE) localStorage.setItem('ngasiran_mock_authenticated', 'true');
      return { success: true };
    }
    return { success: false, error: res.error || 'Registrasi gagal' };
  };

  const logout = () => {
    setUser(null);
    setTenant(null);
    setToken(null);
    localStorage.removeItem('ngasiran_auth_token');
    localStorage.removeItem('ngasiran_mock_authenticated');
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
