export type Role = 'admin' | 'user' | 'viewer';

export interface User {
  id: string;
  username: string;
  email: string;
  role: Role;
  status: string;
  createdAt: string;
  lastLoginAt?: string;
  apiKeyCount: number;
  requestCount24h: number;
}

export interface LoginResponse { user: User; expiresAt: string }
export interface TrendPoint { timestamp: string; value?: number; inputTokens?: number; outputTokens?: number; cacheWriteTokens?: number; cacheReadTokens?: number; cacheHitRate?: number }
export interface ProviderHealth {
  providerId: string;
  displayName: string;
  status: 'healthy' | 'degraded' | 'cooldown' | 'down' | string;
  requestsTotal: number;
  successRate: number;
  avgLatencyMs: number;
  inputTokensTotal: number;
  outputTokensTotal: number;
  cacheWriteTokensTotal: number;
  cacheReadTokensTotal: number;
  costEstimateUsdTotal: number;
  accountIssue?: string;
  rechargeRequired?: boolean;
  rechargeBadge?: string;
}

export interface Activity { id: string; timestamp: string; type: string; message: string; severity: string; actor?: string; target?: string }
export interface ModelUsage { model: string; provider: string; requests: number; tokens: number; cost: number }
export interface DashboardData {
  uptimeSeconds: number;
  totalRequests: number;
  successRate: number;
  activeProviders: number;
  totalProviders: number;
  activeUsers: number;
  totalModels: number;
  avgLatencyMs: number;
  apiKeysTotal: number;
  apiKeysActive: number;
  todayRequests: number;
  todayInputTokens: number;
  todayOutputTokens: number;
  todayCacheWriteTokens: number;
  todayCacheReadTokens: number;
  todayCostEstimate: number;
  requestTimeSeries: TrendPoint[];
  errorTimeSeries: TrendPoint[];
  tokenTimeSeries: TrendPoint[];
  modelUsage: ModelUsage[];
  providerHealth: ProviderHealth[];
  recentActivity: Activity[];
  rangeDataSource: string;
  rangeDataEstimated: boolean;
  rangeDataAtRetentionLimit: boolean;
}

export interface CredentialHealth { status?: string; successRate?: number; cooldownUntil?: string; lastError?: string }
export interface Credential { id: string; providerId: string; name: string; apiKeyEnv: string; baseUrl?: string; status: string; active: boolean; hasApiKey: boolean; health?: CredentialHealth }
export interface ProviderModel { model: string; status: string; displayName?: string; family?: string; contextWindow?: number; default?: boolean }
export interface Provider {
  id: string;
  displayName: string;
  source: string;
  protocol: 'anthropic' | 'openai_compat' | string;
  baseUrl: string;
  apiKeyEnv: string;
  apiKeyRequired: boolean;
  defaultModel: string;
  models: string[];
  modelPrefixes: string[];
  status: string;
  runtimeStatus: string;
  hasApiKey: boolean;
  credentials: Credential[];
  activeCredentialId?: string;
  credentialPoolMode: string;
  modelInventory: ProviderModel[];
  health?: { status?: string; successRate?: number; cooldownUntil?: string; lastError?: string; accountIssue?: string; rechargeRequired?: boolean; recommendedAction?: string };
}

export interface Alias { alias: string; target: string; resolvedProvider: string; resolvedModel: string }
export interface LogRow { id: string; requestId?: string; timestamp: string; status: string; provider: string; model?: string; resolvedModel?: string; username?: string; apiKeyName?: string; teamName?: string; latencyMs?: number; inputTokens?: number; outputTokens?: number; cacheWriteTokens?: number; cacheReadTokens?: number; costEstimate?: number; tokenProvenance?: string; stream?: string; errorMessage?: string }
export interface LogsResponse { logs: LogRow[]; total: number; summary: { totalRequests: number; successRequests: number; totalTokens: number; totalCostEstimate: number; rpm: number; tpm: number } }
export interface LatencyData { p50: number; p90: number; p95: number; p99: number; avg: number; max: number; sampleCount: number; percentilesEstimated: boolean; byModel: Record<string, unknown>; byProvider: Record<string, unknown> }
export interface ApiKeyRow { id: string; userId: string; username: string; name: string; keyPreview: string; teamName?: string; status: string; requestsToday: number; tokensToday: number; monthlyLimitUsd: number; lastUsedAt?: string }
export interface Team { id: string; name: string; slug: string; description?: string; status: string; dailyLimitUsd: number; monthlyLimitUsd: number; dailySpendUsd: number; monthlySpendUsd: number; activeApiKeys: number; requestsToday: number }
export interface Quota { id: string; userId: string; username: string; quotaType: string; limit: number; used: number; period: string; resetAt: string }
export interface SettingsData { gateway: { defaultProvider: string; providerOrder: string[] }; server: { bindAddress: string; maxRequestBodyBytes: number; maxConcurrentRequests: number }; runtime: { apiEndpoint: string; modelsEndpoint: string; adminEndpoint: string }; setup: { ready: boolean; checks: Array<{ id: string; label: string; status: string; detail: string }>; issues: Array<{ severity: string; message: string }> } }

