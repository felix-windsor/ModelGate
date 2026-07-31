import type { Alias, ApiKeyRow, DashboardData, LatencyData, LoginResponse, LogsResponse, Provider, Quota, SettingsData, Team, User } from './types';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...((init.method && init.method !== 'GET') ? { 'x-modelgate-csrf': '1' } : {}),
      ...init.headers,
    },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: { message?: string }; message?: string } | null;
    throw new ApiError(response.status, body?.error?.message ?? body?.message ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  me: () => request<User>('/admin/auth/me'),
  login: (username: string, password: string) => request<LoginResponse>('/admin/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  logout: () => request<{ ok: boolean }>('/admin/auth/logout', { method: 'POST' }),
  dashboard: (range = '24h') => request<DashboardData>(`/admin/dashboard?range=${encodeURIComponent(range)}`),
  providers: () => request<Provider[]>('/admin/providers'),
  aliases: () => request<Alias[]>('/admin/aliases'),
  logs: (params: URLSearchParams) => request<LogsResponse>(`/admin/logs?${params}`),
  latency: () => request<LatencyData>('/admin/latency'),
  users: () => request<User[]>('/admin/users'),
  teams: () => request<Team[]>('/admin/teams'),
  apiKeys: () => request<ApiKeyRow[]>('/admin/api-keys'),
  quotas: () => request<Quota[]>('/admin/quotas'),
  settings: () => request<SettingsData>('/admin/settings'),
  audit: () => request<{ events: Array<{ id: string; timestamp: string; actor?: string; message: string; severity: string }>; total: number }>('/admin/audit'),
};

