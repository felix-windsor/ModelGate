import { AlertTriangle, LoaderCircle } from 'lucide-react';

export function FullPageState({ label, detail }: { label: string; detail?: string }) {
  return <main className="full-state"><div className="brand-mark">MG</div><LoaderCircle className="spin" size={22} /><strong>{label}</strong>{detail && <p>{detail}</p>}</main>;
}
export function PanelState({ error, label = '正在加载…' }: { error?: unknown; label?: string }) {
  if (error) return <div className="panel-state error"><AlertTriangle size={18}/><span>{error instanceof Error ? error.message : '加载失败'}</span></div>;
  return <div className="panel-state"><LoaderCircle className="spin" size={18}/><span>{label}</span></div>;
}
export function EmptyState({ title, detail }: { title: string; detail?: string }) {
  return <div className="empty-state"><span>◇</span><strong>{title}</strong>{detail && <p>{detail}</p>}</div>;
}
