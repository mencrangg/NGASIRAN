/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Unified API Client for NGASIRAN
 * Routes to Apps Script Web App or Mock engine based on VITE_USE_MOCK env var.
 */

import { ApiResponse } from '../types';
import { handleMockAction } from './mock';

const API_URL = import.meta.env.VITE_API_URL || '';

function resolveIsMockMode(): boolean {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === 'true' || params.get('mock') === 'true') {
      localStorage.setItem('ngasiran_force_mock', 'true');
      return true;
    }
    if (params.get('demo') === 'false' || params.get('mock') === 'false' || params.get('live') === 'true') {
      localStorage.removeItem('ngasiran_force_mock');
      return false;
    }
    if (localStorage.getItem('ngasiran_force_mock') === 'true') {
      return true;
    }
  }

  // Fallback to env var: default to mock if VITE_USE_MOCK is not explicitly "false" or no API_URL
  return (
    import.meta.env.VITE_USE_MOCK === 'true' ||
    import.meta.env.VITE_USE_MOCK === undefined ||
    !API_URL
  );
}

export const IS_MOCK_MODE = resolveIsMockMode();

export function toggleForceMockMode(enable: boolean) {
  if (typeof window === 'undefined') return;
  if (enable) {
    localStorage.setItem('ngasiran_force_mock', 'true');
    localStorage.removeItem('ngasiran_auth_token');
    localStorage.removeItem('ngasiran_mock_authenticated');
  } else {
    localStorage.removeItem('ngasiran_force_mock');
    localStorage.removeItem('ngasiran_auth_token');
    localStorage.removeItem('ngasiran_mock_authenticated');
  }
  const url = new URL(window.location.href);
  url.searchParams.delete('demo');
  url.searchParams.delete('mock');
  url.searchParams.delete('live');
  window.location.href = url.pathname;
}

export async function apiRequest<T = any>(
  action: string,
  payload?: any,
  token?: string
): Promise<ApiResponse<T>> {
  // Retrieve token from localStorage if not explicitly supplied
  const resolvedToken = token || localStorage.getItem('ngasiran_auth_token') || undefined;

  if (IS_MOCK_MODE) {
    return handleMockAction(action, resolvedToken, payload) as Promise<ApiResponse<T>>;
  }

  try {
    // Note: Content-Type is 'text/plain;charset=utf-8' to avoid browser CORS preflight on Google Apps Script
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        action,
        token: resolvedToken,
        payload,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
    }

    const json = await response.json();
    return json;
  } catch (error: any) {
    console.error(`[API Client Error] Action: ${action}`, error);
    return {
      ok: false,
      error: error.message || 'Gagal menghubungi server Google Apps Script.',
    };
  }
}
