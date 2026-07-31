export function compact(value: number): string {
  return new Intl.NumberFormat('zh-CN', { notation: 'compact', maximumFractionDigits: 1 }).format(value || 0);
}
export function money(value: number): string { return `$${(value || 0).toFixed(2)}`; }
export function percent(value: number): string { return `${(value || 0).toFixed(2)}%`; }
export function duration(ms: number): string { return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${Math.round(ms || 0)}ms`; }
export function dateTime(value?: string): string {
  if (!value) return '—';
  const numeric = Number(value);
  const date = new Date(Number.isFinite(numeric) ? numeric : value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date);
}
export function roleLabel(role: string): string { return ({ admin: '管理员', user: '普通用户', viewer: '只读用户' } as Record<string,string>)[role] ?? role; }
