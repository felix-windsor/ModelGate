import { useQuery } from '@tanstack/react-query';
import { KeyRound, Shield, UsersRound, WalletCards } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api';
import { compact, dateTime, money, roleLabel } from '../format';
import { Ring, StatusChip } from '../components/DataViz';
import { EmptyState, PanelState } from '../components/States';
import type { User } from '../types';

type Tab = 'users'|'teams'|'keys'|'quotas';
export function GovernancePage({user}:{user:User}) {
  const [tab,setTab]=useState<Tab>(user.role==='user'?'keys':'users');
  const users=useQuery({queryKey:['users'],queryFn:api.users}); const teams=useQuery({queryKey:['teams'],queryFn:api.teams}); const keys=useQuery({queryKey:['apiKeys'],queryFn:api.apiKeys}); const quotas=useQuery({queryKey:['quotas'],queryFn:api.quotas});
  const pending=[users,teams,keys,quotas].some(q=>q.isLoading); const error=[users,teams,keys,quotas].find(q=>q.error)?.error;
  if(pending||error) return <PanelState error={error} label="正在读取治理策略…"/>;
  const tabs:Array<{id:Tab;label:string;icon:typeof UsersRound;count:number}>=[{id:'users',label:'用户',icon:UsersRound,count:users.data?.length||0},{id:'teams',label:'团队',icon:Shield,count:teams.data?.length||0},{id:'keys',label:'API Keys',icon:KeyRound,count:keys.data?.length||0},{id:'quotas',label:'周期配额',icon:WalletCards,count:quotas.data?.length||0}];
  return <div className="governance-layout"><aside className="governance-tabs panel">{tabs.map(item=><button key={item.id} className={tab===item.id?'active':''} onClick={()=>setTab(item.id)}><item.icon size={16}/><span>{item.label}</span><b>{item.count}</b></button>)}<div className="role-boundary"><span>当前权限</span><strong>{roleLabel(user.role)}</strong><p>{user.role==='admin'?'可管理控制面全部资源':user.role==='user'?'仅可读取自身资源并维护自己的密钥名称':'仅可读取，无变更权限'}</p></div></aside>
    <section className="governance-content panel"><div className="panel-title"><div><span>ACCESS GOVERNANCE</span><h2>{tabs.find(x=>x.id===tab)?.label}</h2></div><span className="read-scope">读取视图</span></div>
      {tab==='users'&&<div className="entity-grid">{users.data!.map(item=><article key={item.id}><span className="entity-avatar">{item.username.slice(0,2).toUpperCase()}</span><div><strong>{item.username}</strong><small>{item.email}</small></div><StatusChip status={item.status}/><dl><div><dt>角色</dt><dd>{roleLabel(item.role)}</dd></div><div><dt>API Keys</dt><dd>{item.apiKeyCount}</dd></div><div><dt>24h 请求</dt><dd>{compact(item.requestCount24h)}</dd></div></dl></article>)}</div>}
      {tab==='teams'&&<div className="entity-grid">{teams.data!.map(item=><article key={item.id}><span className="entity-avatar team">{item.name.slice(0,2).toUpperCase()}</span><div><strong>{item.name}</strong><small>{item.slug}</small></div><StatusChip status={item.status}/><dl><div><dt>今日消费</dt><dd>{money(item.dailySpendUsd)}</dd></div><div><dt>月度消费</dt><dd>{money(item.monthlySpendUsd)}</dd></div><div><dt>活跃密钥</dt><dd>{item.activeApiKeys}</dd></div></dl></article>)}</div>}
      {tab==='keys'&&<div className="data-list">{keys.data!.map(item=><div className="key-row" key={item.id}><span className="key-icon"><KeyRound size={16}/></span><div><strong>{item.name}</strong><small>{item.keyPreview} · {item.username}</small></div><StatusChip status={item.status}/><div><strong>{compact(item.requestsToday)}</strong><small>今日请求</small></div><div><strong>{compact(item.tokensToday)}</strong><small>今日 Token</small></div><div><strong>{dateTime(item.lastUsedAt)}</strong><small>最近使用</small></div></div>)}</div>}
      {tab==='quotas'&&<div className="quota-grid">{quotas.data!.map(item=>{const used=item.limit?item.used/item.limit*100:0;return <article key={item.id}><Ring value={used} tone={used>80?'amber':'green'}/><div><span>{item.quotaType}</span><h3>{item.username}</h3><p>{item.used.toLocaleString()} / {item.limit.toLocaleString()} · {item.period}</p><small>{dateTime(item.resetAt)} 重置</small></div></article>})}</div>}
      {((tab==='users'&&!users.data!.length)||(tab==='teams'&&!teams.data!.length)||(tab==='keys'&&!keys.data!.length)||(tab==='quotas'&&!quotas.data!.length))&&<EmptyState title="暂无资源"/>}
    </section></div>;
}
