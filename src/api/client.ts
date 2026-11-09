/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Unified API Client for NGASIRAN
 * Routes to Apps Script Web App or Mock engine based on VITE_USE_MOCK env var.
 */

import { ApiResponse } from '../types';
import { handleMockAction } from './mock';

const API_URL = import.meta.env.VITE_API_URL || '';
// In preview, default to mock mode if VITE_USE_MOCK is not explicitly "false" or if no API_URL is set
export const IS_MOCK_MODE =
  import.meta.env.VITE_USE_MOCK === 'true' ||
  import.meta.env.VITE_USE_MOCK === undefined ||
  !API_URL;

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
