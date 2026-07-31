import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Clock, Coins, Filter, Search, Timer, Zap } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api';
import { compact, dateTime, duration, money, percent } from '../format';
import { StatusChip } from '../components/DataViz';
import { EmptyState, PanelState } from '../components/States';

export function LogsPage() {
  const [search,setSearch]=useState(''); const [status,setStatus]=useState(''); const [page,setPage]=useState(1);
  const params = new URLSearchParams({page:String(page),pageSize:'20'}); if(search) params.set('search',search); if(status) params.set('status',status);
  const logs = useQuery({queryKey:['logs',page,search,status],queryFn:()=>api.logs(params)}); const latency = useQuery({queryKey:['latency'],queryFn:api.latency});
  if (logs.isLoading || logs.isError || latency.isLoading || latency.isError) return <PanelState error={logs.error ?? latency.error} label="正在读取请求索引…"/>;
  const summary=logs.data!.summary; const success=summary.totalRequests?summary.successRequests/summary.totalRequests*100:0;
  return <div className="page-stack"><section className="metric-strip logs-metrics"><article><div><span>筛选请求</span><strong>{compact(summary.totalRequests)}</strong></div><em>{percent(success)} success</em></article><article><div><span>P95 延迟</span><strong>{duration(latency.data!.p95)}</strong></div><em>{latency.data!.percentilesEstimated?'estimated':'persisted usage'}</em></article><article><div><span>Token</span><strong>{compact(summary.totalTokens)}</strong></div><em>{compact(summary.tpm)} TPM</em></article><article><div><span>成本估算</span><strong>{money(summary.totalCostEstimate)}</strong></div><em className="estimate-label">estimate</em></article></section>
    <section className="panel log-panel"><div className="log-toolbar"><label><Search size={15}/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder="请求 ID、模型、用户、团队…"/></label><button className={!status?'active':''} onClick={()=>setStatus('')}>全部</button><button className={status==='success'?'active':''} onClick={()=>setStatus('success')}>成功</button><button className={status==='error'?'active':''} onClick={()=>setStatus('error')}>错误</button><span/><button><Filter size={14}/>更多筛选</button></div>
      {logs.data!.logs.length ? <div className="table-wrap"><table><thead><tr><th>时间 / 请求</th><th>状态</th><th>模型路由</th><th>身份</th><th>延迟</th><th>Token</th><th>费用</th></tr></thead><tbody>{logs.data!.logs.map(row=><tr key={row.id}><td><strong>{dateTime(row.timestamp)}</strong><small>{row.requestId||row.id}</small></td><td><StatusChip status={row.status}/></td><td><strong>{row.model||'—'}</strong><small>{row.provider}:{row.resolvedModel}</small></td><td><strong>{row.username||'legacy client'}</strong><small>{row.teamName||row.apiKeyName||'—'}</small></td><td><strong>{duration(row.latencyMs||0)}</strong><small>{row.stream||'—'}</small></td><td><strong>{compact((row.inputTokens||0)+(row.outputTokens||0)+(row.cacheReadTokens||0)+(row.cacheWriteTokens||0))}</strong><small>in {compact(row.inputTokens||0)} · out {compact(row.outputTokens||0)}</small></td><td><strong>{money(row.costEstimate||0)}</strong><small>{row.tokenProvenance||'estimate'}</small></td></tr>)}</tbody></table></div>:<EmptyState title="没有符合条件的请求" detail="尝试清除筛选条件"/>}
      <div className="pagination"><span>共 {logs.data!.total} 条</span><button disabled={page===1} onClick={()=>setPage(p=>Math.max(1,p-1))}><ChevronLeft size={15}/></button><b>{page}</b><button disabled={page*20>=logs.data!.total} onClick={()=>setPage(p=>p+1)}><ChevronRight size={15}/></button></div>
    </section></div>;
}

