import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Activity, Boxes, ChevronDown, Command, KeyRound, LogOut, Network, Search, Settings, ShieldCheck, UsersRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { api } from '../api';
import { roleLabel } from '../format';
import type { User } from '../types';

const groups = [
  { label: '观察', items: [{ to: '/', label: '运行态势', icon: Activity }, { to: '/logs', label: '请求与延迟', icon: Search }] },
  { label: '编排', items: [{ to: '/routes', label: '路由工作台', icon: Network }, { to: '/providers', label: '供应商与模型', icon: Boxes }] },
  { label: '治理', items: [{ to: '/governance', label: '身份、密钥与配额', icon: UsersRound }, { to: '/settings', label: '系统与审计', icon: ShieldCheck }] },
];

const titles: Record<string, { eyebrow: string; title: string; detail: string }> = {
  '/': { eyebrow: 'OBSERVE / OVERVIEW', title: '运行态势', detail: '请求、成本、延迟与上游健康的一致视图' },
  '/logs': { eyebrow: 'OBSERVE / REQUESTS', title: '请求与延迟', detail: '从聚合指标下钻到单次请求' },
  '/routes': { eyebrow: 'ORCHESTRATE / ROUTES', title: '路由工作台', detail: '验证 alias → model → provider → credential 的确定性路径' },
  '/providers': { eyebrow: 'ORCHESTRATE / UPSTREAMS', title: '供应商与模型', detail: '协议、模型目录、凭证池与运行健康' },
  '/governance': { eyebrow: 'GOVERN / ACCESS', title: '身份、密钥与配额', detail: '在同一边界内管理人员、团队和消费策略' },
  '/settings': { eyebrow: 'GOVERN / SYSTEM', title: '系统与审计', detail: '运行配置、校验状态和变更记录' },
};

export function AppShell({ user, children }: { user: User; children: ReactNode }) {
  const [location, navigate] = useLocation(); const queryClient = useQueryClient();
  const title = titles[location] ?? titles['/']!;
  const logout = useMutation({ mutationFn: api.logout, onSettled: () => { queryClient.clear(); navigate('/login', { replace: true }); } });
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark">MG</span><div><strong>ModelGate</strong><small>Gateway Control</small></div></div>
      <button className="workspace" disabled title="ModelGate 当前定位为单主机控制面"><span>工作空间<small>Single host</small></span><ChevronDown size={15}/></button>
      <nav>{groups.map(group => <section key={group.label}><p>{group.label}</p>{group.items.map(item => <Link key={item.to} href={item.to} className={location === item.to ? 'active' : ''}><item.icon size={17}/><span>{item.label}</span></Link>)}</section>)}</nav>
      <div className="system-ready"><i></i><div><strong>Control plane ready</strong><small>会话与 API 同源保护</small></div></div>
    </aside>
    <div className="page-shell">
      <header className="topbar"><div><span className="page-eyebrow">{title.eyebrow}</span><h1>{title.title}</h1><p>{title.detail}</p></div><div className="top-actions"><button className="command-button" disabled title="命令面板将在写操作阶段接入"><Command size={15}/><span>搜索或运行命令</span><kbd>⌘ K</kbd></button><div className="user-menu"><span>{user.username.slice(0,2).toUpperCase()}</span><div><strong>{user.username}</strong><small>{roleLabel(user.role)}</small></div><button aria-label="退出登录" onClick={() => logout.mutate()}><LogOut size={15}/></button></div></div></header>
      <main className="page-content">{children}</main>
    </div>
  </div>;
}
