import { useQuery } from '@tanstack/react-query';
import { ArrowDown, CheckCircle2, ChevronRight, CircleDot, Network, RefreshCw, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api } from '../api';
import { StatusChip } from '../components/DataViz';
import { EmptyState, PanelState } from '../components/States';

export function RoutesPage() {
  const aliases = useQuery({ queryKey:['aliases'], queryFn:api.aliases });
  const providers = useQuery({ queryKey:['providers'], queryFn:api.providers });
  const [selected, setSelected] = useState<string>();
  const activeAlias = aliases.data?.find(a => a.alias === selected) ?? aliases.data?.[0];
  const provider = providers.data?.find(p => p.id === activeAlias?.resolvedProvider);
  const fallbacks = useMemo(() => providers.data?.filter(p => p.id !== provider?.id && p.models.includes(activeAlias?.resolvedModel ?? '') && p.status === 'active') ?? [], [providers.data,provider?.id,activeAlias?.resolvedModel]);
  if (aliases.isLoading || providers.isLoading || aliases.isError || providers.isError) return <PanelState error={aliases.error ?? providers.error} label="正在解析路由拓扑…"/>;
  return <div className="route-workspace">
    <aside className="route-index panel"><div className="panel-title"><div><span>MODEL ENTRYPOINTS</span><h2>模型入口</h2></div><b>{aliases.data?.length ?? 0}</b></div><div className="route-search"><Network size={14}/><span>确定性解析顺序</span></div>{aliases.data?.length ? aliases.data.map(alias => <button key={alias.alias} className={alias.alias === activeAlias?.alias ? 'active' : ''} onClick={() => setSelected(alias.alias)}><span>⇄</span><div><strong>{alias.alias}</strong><small>{alias.target}</small></div><ChevronRight size={14}/></button>) : <EmptyState title="尚未配置模型别名" detail="仍可使用 provider:model 或精确模型名"/>}<div className="resolution-order"><span>解析优先级</span><ol><li>显式 provider:model</li><li>模型别名</li><li>精确模型匹配</li><li>前缀匹配</li><li>默认供应商</li></ol></div></aside>
    <section className="route-detail">
      {activeAlias ? <><article className="panel route-pipeline"><div className="panel-title"><div><span>LIVE RESOLUTION</span><h2>{activeAlias.alias}</h2></div><span className="sync-state"><i></i>来自运行配置</span></div><div className="pipeline-grid"><PipelineStep number="01" label="REQUESTED MODEL" value={activeAlias.alias} note="alias"/><ArrowDown/><PipelineStep number="02" label="RESOLVED TARGET" value={`${activeAlias.resolvedProvider}:${activeAlias.resolvedModel}`} note="exact target" active/><ArrowDown/><PipelineStep number="03" label="UPSTREAM ATTEMPT" value={`${provider?.displayName ?? activeAlias.resolvedProvider} / ${provider?.activeCredentialId ?? 'base credential'}`} note={provider?.runtimeStatus ?? 'unknown'} status={provider?.runtimeStatus}/></div><div className="accounting-note"><ShieldCheck size={18}/><p><strong>Attempt-scoped accounting</strong><br/>只有实际发送到上游的 attempt 才消耗用户、API Key 与团队配额；认证和预检拒绝不会计费。</p></div></article>
      <div className="route-side-grid"><article className="panel"><div className="panel-title"><div><span>PROVIDER INSPECTOR</span><h2>当前目标</h2></div><CircleDot size={16}/></div>{provider ? <div className="inspector-list"><label>供应商<strong>{provider.displayName}</strong></label><label>协议适配<strong>{provider.protocol === 'openai_compat' ? 'Anthropic → OpenAI' : 'Anthropic pass-through'}</strong></label><label>默认模型<strong>{provider.defaultModel}</strong></label><label>凭证池<strong>{provider.credentialPoolMode} · {provider.credentials.length} accounts</strong></label><label>运行状态<StatusChip status={provider.runtimeStatus}/></label></div> : <EmptyState title="供应商不可见"/>}</article>
      <article className="panel"><div className="panel-title"><div><span>ELIGIBLE FALLBACKS</span><h2>故障转移候选</h2></div><RefreshCw size={15}/></div><p className="panel-copy">仅 transport、429 与 5xx 可以触发 fallback；普通 4xx 不会静默重试。</p>{fallbacks.length ? fallbacks.map(item => <div className="fallback-row" key={item.id}><CheckCircle2 size={15}/><div><strong>{item.displayName}</strong><small>{activeAlias.resolvedModel}</small></div><StatusChip status={item.runtimeStatus}/></div>) : <EmptyState title="没有同模型候选" detail="当前路径不会跨模型降级"/>}</article></div></> : <article className="panel"><EmptyState title="选择一个模型入口"/></article>}
    </section>
  </div>;
}
function PipelineStep({number,label,value,note,active,status}:{number:string;label:string;value:string;note:string;active?:boolean;status?:string}) { return <div className={`pipeline-step ${active ? 'active':''}`}><span>{number}</span><div><small>{label}</small><strong>{value}</strong></div>{status ? <StatusChip status={status}/> : <em>{note}</em>}</div>; }

