import type { TrendPoint } from '../types';

export function MiniLine({ points, color = '#2f7d59' }: { points: TrendPoint[]; color?: string }) {
  const values = points.map(point => point.value ?? 0);
  const max = Math.max(...values, 1); const min = Math.min(...values, 0); const span = Math.max(max - min, 1);
  const path = values.map((value, index) => `${index ? 'L' : 'M'} ${(index / Math.max(values.length - 1, 1)) * 100} ${45 - ((value - min) / span) * 38}`).join(' ');
  return <svg className="mini-line" viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true"><path d={`${path} L 100 48 L 0 48Z`} fill={color} opacity=".1"/><path d={path} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke"/></svg>;
}

export function MainChart({ points }: { points: TrendPoint[] }) {
  const safe = points.length > 1 ? points : [{ value: 0 }, { value: 0 }];
  const values = safe.map(point => point.value ?? 0); const max = Math.max(...values, 1);
  const path = values.map((value, index) => `${index ? 'L' : 'M'} ${(index / (values.length - 1)) * 900} ${220 - (value / max) * 180}`).join(' ');
  return <div className="main-chart"><svg viewBox="0 0 900 240" preserveAspectRatio="none"><defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#347d5d" stopOpacity=".22"/><stop offset="1" stopColor="#347d5d" stopOpacity="0"/></linearGradient></defs><g className="chart-grid"><path d="M0 40H900M0 100H900M0 160H900M0 220H900"/></g><path d={`${path} L900 240 L0 240Z`} fill="url(#chartFill)"/><path d={path} fill="none" stroke="#347d5d" strokeWidth="2.4" vectorEffect="non-scaling-stroke"/></svg><div><span>范围开始</span><span>中点</span><span>当前</span></div></div>;
}

export function StatusChip({ status, label }: { status: string; label?: string }) {
  const tone = status === 'healthy' || status === 'active' || status === 'success' ? 'good' : status === 'cooldown' || status === 'degraded' || status === 'timeout' ? 'warn' : status === 'inactive' || status === 'disabled' ? 'muted' : 'bad';
  return <span className={`status-chip ${tone}`}><i></i>{label ?? status}</span>;
}

export function Ring({ value, tone = 'green' }: { value: number; tone?: 'green' | 'amber' }) {
  const safe = Math.max(0, Math.min(value, 100));
  return <span className={`ring ${tone}`} style={{ background: `conic-gradient(var(--ring-color) ${safe}%, #e4e1d8 0)` }}><i>{Math.round(safe)}%</i></span>;
}

