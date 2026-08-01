export const ROUTES = {
  LOGIN: "/login",
  DASHBOARD: "/dashboard",
  GUIDE: "/guide",
  API_KEYS: "/api-keys",
  USERS: "/users",
  QUOTAS: "/quotas",
  MODELS: "/models",
  LOGS: "/logs",
  ENTERPRISE: "/enterprise",
  GOVERNANCE: "/governance",
  SETTINGS: "/settings",
} as const

export const NAV_ITEMS = [
  { path: ROUTES.DASHBOARD, label: "运行态势", icon: "LayoutDashboard", section: "观察", keywords: "概览 仪表盘 监控 健康", adminOnly: false },
  { path: ROUTES.LOGS, label: "请求与延迟", icon: "ScrollText", section: "观察", keywords: "请求 日志 错误 trace 延迟 费用", adminOnly: false },
  { path: ROUTES.ENTERPRISE, label: "企业运行", icon: "ShieldCheck", section: "观察", keywords: "企业 账本 ledger 幂等 租约 attempt tenant", adminOnly: true },
  { path: ROUTES.GOVERNANCE, label: "治理与审批", icon: "Scale", section: "治理", keywords: "审批 双人 高风险 路由 外发 Provider 预算", adminOnly: true },
  { path: ROUTES.MODELS, label: "供应商与模型", icon: "Boxes", section: "编排", keywords: "模型 provider 供应商 渠道 路由 凭证", adminOnly: true },
  { path: ROUTES.API_KEYS, label: "客户端密钥", icon: "KeyRound", section: "治理", keywords: "api key token 密钥 项目", adminOnly: false },
  { path: ROUTES.USERS, label: "用户与团队", icon: "Users", section: "治理", keywords: "用户 团队 角色 权限 账号", adminOnly: true },
  { path: ROUTES.QUOTAS, label: "配额策略", icon: "Gauge", section: "治理", keywords: "配额 token 请求 费用 限额", adminOnly: true },
  { path: ROUTES.SETTINGS, label: "系统与审计", icon: "Settings", section: "系统", keywords: "设置 配置 运维 安全 诊断 审计 备份", adminOnly: true },
  { path: ROUTES.GUIDE, label: "使用说明", icon: "BookOpen", section: "帮助", keywords: "帮助 使用说明 接入 API Key Claude Code OpenAI Quant", adminOnly: false },
] as const

export const NAV_SECTIONS = ["观察", "编排", "治理", "系统", "帮助"] as const

export function navItemsForRole(role?: string) {
  return NAV_ITEMS.filter((item) => !item.adminOnly || role === "admin")
}

export const ROLE_LABELS: Record<string, string> = {
  admin: "管理员",
  user: "普通用户",
  viewer: "只读用户",
}

export const STATUS_COLORS: Record<string, string> = {
  active: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  disabled: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
  suspended: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
  success: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  error: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
  timeout: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
  healthy: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300",
  degraded: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300",
  down: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
  inactive: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
  error_badge: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300",
}

export const PROVIDER_PROTOCOL_LABELS: Record<string, string> = {
  anthropic: "Anthropic",
  "openai-compat": "OpenAI 兼容",
}
