import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, ArrowUpRight, Clock3, Coins, Gauge, ServerCog } from 'lucide-react';
import { Link as WouterLink } from 'wouter';
import type { ReactNode } from 'react';
import { api } from '../api';
import { compact, dateTime, duration, money, percent } from '../format';
import { MainChart, MiniLine, StatusChip } from '../components/DataViz';
import { EmptyState, PanelState } from '../components/States';

const Link = ({ to, children }: { to: string; children: ReactNode }) => <WouterLink href={to}>{children}</WouterLink>;

export function OverviewPage() {
  const query = useQuery({ queryKey: ['dashboard','24h'], queryFn: () => api.dashboard('24h'), refetchInterval: 30_000 });
  if (query.isLoading || query.isError) return <PanelState error={query.error} label="正在汇总运行态势…" />;
  const data = query.data!;
  const totalTokens = data.todayInputTokens + data.todayOutputTokens + data.todayCacheReadTokens + data.todayCacheWriteTokens;
  const attention = data.providerHealth.filter(p => p.status !== 'healthy' || p.rechargeRequired);
  return <div className="page-stack">
    <div className="context-row"><span className="live-indicator"><i></i>每 30 秒刷新</span><span>数据源：{data.rangeDataSource}{data.rangeDataEstimated ? ' · process estimate' : ''}</span><div/><button className="select-button">最近 24 小时⌄</button></div>
    <section className="metric-strip">
      <article><div><span>今日请求</span><strong>{compact(data.todayRequests)}</strong></div><em><ArrowUpRight size={13}/> 累计 {compact(data.totalRequests)}</em><MiniLine points={data.requestTimeSeries}/></article>
      <article><div><span>成功率</span><strong>{percent(data.successRate)}</strong></div><em className="positive"><Gauge size={13}/> Gateway health</em><MiniLine points={data.requestTimeSeries} color="#3e6c9f"/></article>
      <article><div><span>Token 吞吐</span><strong>{compact(totalTokens)}</strong></div><em>输入 {compact(data.todayInputTokens)}</em><MiniLine points={data.tokenTimeSeries.map(p => ({...p,value:(p.inputTokens ?? 0)+(p.outputTokens ?? 0)}))} color="#745b9f"/></article>
      <article><div><span>今日成本估算</span><strong>{money(data.todayCostEstimate)}</strong></div><em className="estimate-label"><Coins size={13}/> estimate</em><div className="estimate-track"><i style={{width:`${Math.min(data.todayCostEstimate,100)}%`}}/></div></article>
    </section>
    <section className="overview-grid">
      <article className="panel chart-panel"><div className="panel-title"><div><span>REQUEST VOLUME</span><h2>请求趋势</h2></div><div className="chart-summary"><strong>{duration(data.avgLatencyMs)}</strong><small>平均延迟</small></div></div><MainChart points={data.requestTimeSeries}/></article>
      <aside className="panel attention-panel"><div className="panel-title"><div><span>ATTENTION</span><h2>需要处理</h2></div><b>{attention.length}</b></div>{attention.length ? attention.slice(0,3).map(provider => <div className="attention-item" key={provider.providerId}><div><AlertTriangle size={15}/><span>{provider.rechargeRequired ? '余额或账户异常' : provider.status === 'cooldown' ? '上游正在冷却' : '成功率下降'}</span></div><strong>{provider.displayName}</strong><p>{provider.rechargeRequired ? '需要检查上游账户余额。' : `${percent(provider.successRate)} 成功率 · ${duration(provider.avgLatencyMs)} 平均延迟`}</p><Link to="/providers">查看供应商 →</Link></div>) : <EmptyState title="当前无需处理" detail="所有上游处于健康状态"/>}</aside>
    </section>
    <section className="lower-grid"><article className="panel"><div className="panel-title"><div><span>UPSTREAM MATRIX</span><h2>供应商健康</h2></div><Link to="/providers">管理供应商 →</Link></div><div className="data-list">{data.providerHealth.map(provider => <div className="provider-health-row" key={provider.providerId}><span className="provider-glyph">{provider.displayName.slice(0,1).toUpperCase()}</span><div><strong>{provider.displayName}</strong><small>{compact(provider.requestsTotal)} requests</small></div><StatusChip status={provider.rechargeRequired ? 'error' : provider.status} label={provider.rechargeRequired ? '等待充值' : provider.status}/><div><strong>{percent(provider.successRate)}</strong><small>成功率</small></div><div><strong>{duration(provider.avgLatencyMs)}</strong><small>平均延迟</small></div><div><strong>{money(provider.costEstimateUsdTotal)}</strong><small>estimate</small></div></div>)}</div></article>
      <article className="panel"><div className="panel-title"><div><span>LIVE FEED</span><h2>最近活动</h2></div><Clock3 size={16}/></div><div className="activity-list">{data.recentActivity.length ? data.recentActivity.map(item => <div className="activity-row" key={item.id}><i className={item.severity}/><div><strong>{item.message}</strong><small>{item.actor || item.type}</small></div><time>{dateTime(item.timestamp)}</time></div>) : <EmptyState title="暂无活动"/>}</div></article>
    </section>
  </div>;
}
