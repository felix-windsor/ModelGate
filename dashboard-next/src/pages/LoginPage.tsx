import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, KeyRound, LockKeyhole, Server } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useLocation } from 'wouter';
import { api } from '../api';

export function LoginPage() {
  const [username, setUsername] = useState(''); const [password, setPassword] = useState('');
  const [, navigate] = useLocation(); const queryClient = useQueryClient();
  const login = useMutation({ mutationFn: () => api.login(username, password), onSuccess: data => { queryClient.setQueryData(['session'], data.user); navigate('/', { replace: true }); } });
  const submit = (event: FormEvent) => { event.preventDefault(); if (username.trim() && password) login.mutate(); };
  return <main className="login-page"><section className="login-story"><div className="brand inverse"><span className="brand-mark">MG</span><div><strong>ModelGate</strong><small>Gateway Control</small></div></div><div className="story-copy"><span>SELF-HOSTED LLM GATEWAY</span><h1>让每一次模型调用<br/>都有迹可循。</h1><p>确定性路由、协议转换、配额治理与运行可观测性，在同一个可信控制面中完成。</p><div className="story-path"><span><Server size={16}/> Client</span><i>→</i><span className="selected"><LockKeyhole size={16}/> ModelGate</span><i>→</i><span><KeyRound size={16}/> Provider</span></div></div><footer>Data plane protected · Control plane isolated</footer></section>
    <section className="login-form-wrap"><form className="login-form" onSubmit={submit}><span className="form-eyebrow">CONTROL PLANE ACCESS</span><h2>欢迎回来</h2><p>使用控制台账号登录。数据面 Router Token 无法用于这里。</p><label>用户名<input autoFocus autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} placeholder="请输入用户名" /></label><label>密码<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="请输入密码" /></label>{login.isError && <div className="form-error">{login.error.message}</div>}<button className="primary-button" disabled={login.isPending || !username.trim() || !password}>{login.isPending ? '正在验证…' : <>进入控制面 <ArrowRight size={16}/></>}</button><small className="security-note">会话凭据存储于 HttpOnly Cookie，写操作受 CSRF 与同源策略保护。</small></form></section></main>;
}
