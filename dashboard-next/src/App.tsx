import { useQuery } from '@tanstack/react-query';
import { Redirect, Route, Switch, useLocation } from 'wouter';
import { api, ApiError } from './api';
import { AppShell } from './components/AppShell';
import { FullPageState } from './components/States';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { RoutesPage } from './pages/RoutesPage';
import { ProvidersPage } from './pages/ProvidersPage';
import { LogsPage } from './pages/LogsPage';
import { GovernancePage } from './pages/GovernancePage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const [location] = useLocation();
  const session = useQuery({ queryKey: ['session'], queryFn: api.me, retry: false });
  if (session.isLoading) return <FullPageState label="正在连接控制面…" />;
  if (session.error instanceof ApiError && session.error.status === 401) {
    return location === '/login' ? <LoginPage /> : <Redirect to="/login" />;
  }
  if (session.isError || !session.data) {
    const backendUnavailable = !(session.error instanceof ApiError) || session.error.status >= 500;
    return <FullPageState
      label="无法连接 ModelGate"
      detail={backendUnavailable
        ? '后端未启动或开发代理不可达。请先在仓库根目录运行 scripts/start.sh，然后刷新页面。'
        : session.error instanceof Error ? session.error.message : undefined}
    />;
  }
  if (location === '/login') return <Redirect to="/" />;
  return (
    <AppShell user={session.data}>
      <Switch>
        <Route path="/"><OverviewPage /></Route>
        <Route path="/routes"><RoutesPage /></Route>
        <Route path="/providers"><ProvidersPage /></Route>
        <Route path="/logs"><LogsPage /></Route>
        <Route path="/governance"><GovernancePage user={session.data} /></Route>
        <Route path="/settings"><SettingsPage user={session.data} /></Route>
        <Route><Redirect to="/" /></Route>
      </Switch>
    </AppShell>
  );
}
