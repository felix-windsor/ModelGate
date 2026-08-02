import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, Fingerprint, KeyRound, LockKeyhole, Server, ShieldCheck, UserRound } from 'lucide-react'
import { BrandMark } from '@/components/brand/BrandMark'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/stores'
import { authService, type AuthMethods } from '@/services/auth.service'
import {
  buildOidcStartUrl,
  oidcErrorMessage,
  safeReturnPath,
  withoutOidcError,
} from '@/features/auth/login-auth'
import {
  BRAND_STORAGE_KEYS,
  LEGACY_BRAND_STORAGE_KEYS,
  consumeMigratedStorage,
  readMigratedStorage,
} from '@/lib/brand-storage'

function readLocalValue(key: string, legacyKey: string): string {
  try {
    return readMigratedStorage(window.localStorage, key, legacyKey) || ''
  } catch {
    return ''
  }
}

function consumeSessionValue(key: string, legacyKey: string): string {
  try {
    return consumeMigratedStorage(window.sessionStorage, key, legacyKey)
  } catch {
    return ''
  }
}

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [username, setUsername] = useState(() => readLocalValue(
    BRAND_STORAGE_KEYS.lastUsername,
    LEGACY_BRAND_STORAGE_KEYS.lastUsername,
  ))
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [oidcError, setOidcError] = useState(() => oidcErrorMessage(location.search))
  const [authMethods, setAuthMethods] = useState<AuthMethods | null>(null)
  const [sessionNotice] = useState(() => consumeSessionValue(
    BRAND_STORAGE_KEYS.authNotice,
    LEGACY_BRAND_STORAGE_KEYS.authNotice,
  ))
  const [storedReturnTo] = useState(() => consumeSessionValue(
    BRAND_STORAGE_KEYS.returnTo,
    LEGACY_BRAND_STORAGE_KEYS.returnTo,
  ))
  const login = useAuthStore((state) => state.login)
  const from = (location.state as { from?: { pathname?: string; search?: string; hash?: string } } | null)?.from
  const locationReturnTo = from?.pathname ? `${from.pathname}${from.search || ''}${from.hash || ''}` : ''
  const returnTo = safeReturnPath(locationReturnTo) || safeReturnPath(storedReturnTo) || '/dashboard'
  const passwordEnabled = authMethods?.passwordEnabled ?? true
  const oidcEnabled = authMethods?.oidc.enabled === true && !!authMethods.oidc.startUrl.trim()

  useEffect(() => {
    try {
      window.sessionStorage.removeItem(BRAND_STORAGE_KEYS.authNotice)
      window.sessionStorage.removeItem(BRAND_STORAGE_KEYS.returnTo)
    } catch {
      // Session storage can be unavailable in hardened browser contexts.
    }
  }, [])

  useEffect(() => {
    let active = true
    authService.getMethods()
      .then((methods) => {
        if (active) setAuthMethods(methods)
      })
      .catch(() => {
        // Keep password login available when capability discovery is unavailable.
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const message = oidcErrorMessage(location.search)
    if (!message) return
    navigate({
      pathname: location.pathname,
      search: withoutOidcError(location.search),
      hash: location.hash,
    }, { replace: true, state: location.state })
  }, [location.hash, location.pathname, location.search, location.state, navigate])

  const handleOidcLogin = () => {
    if (!oidcEnabled || !authMethods) return
    try {
      window.location.assign(buildOidcStartUrl(authMethods.oidc.startUrl, returnTo, window.location.origin))
    } catch {
      setOidcError('企业单点登录暂不可用，请联系管理员。')
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!username.trim() || !password) {
      setError('请输入用户名和密码')
      return
    }

    setLoading(true)
    setError('')
    try {
      await login(username.trim(), password)
      window.localStorage.setItem(BRAND_STORAGE_KEYS.lastUsername, username.trim())
      navigate(returnTo, { replace: true })
    } catch {
      setError('登录失败，请检查用户名或密码')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-dvh bg-background text-foreground lg:grid-cols-[minmax(0,1.08fr)_minmax(440px,0.92fr)]">
      <section className="relative hidden min-h-dvh flex-col overflow-hidden border-r border-border bg-muted/55 px-10 py-8 lg:flex xl:px-16 xl:py-12">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <BrandMark className="h-6 w-6" />
          </div>
          <div>
            <strong className="block text-sm font-semibold tracking-tight">ModelGate</strong>
            <span className="mt-0.5 block text-[10px] text-muted-foreground">LLM Gateway Control Plane</span>
          </div>
        </div>

        <div className="my-auto w-full max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground shadow-xs">
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
            Self-hosted · Anthropic compatible
          </div>
          <h1 className="mt-5 max-w-xl text-[2.75rem] font-semibold leading-[1.12] tracking-[-0.04em] xl:text-5xl">
            让每一次模型调用，都清晰、可控、可追溯。
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground">
            在同一个可信控制面中管理确定性路由、协议转换、配额治理和运行可观测性。
          </p>

          <div className="mt-9 rounded-xl border border-border bg-card p-5 shadow-sm">
            <p className="text-xs font-medium text-muted-foreground">请求数据流</p>
            <div className="mt-4 grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-3">
              <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3 py-3 text-xs font-medium">
                <Server className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate">Client</span>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              <div className="flex min-w-0 items-center gap-2 rounded-lg border border-primary/30 bg-accent px-3 py-3 text-xs font-semibold text-accent-foreground">
                <LockKeyhole className="h-4 w-4 shrink-0 text-primary" />
                <span className="truncate">ModelGate</span>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              <div className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-background px-3 py-3 text-xs font-medium">
                <KeyRound className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="truncate">Provider</span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-3 divide-x divide-border border-t border-border pt-4 text-xs">
              <div className="pr-4"><strong className="block font-semibold text-foreground">真实请求日志</strong><span className="mt-1 block text-muted-foreground">延迟与 Token 可下钻</span></div>
              <div className="px-4"><strong className="block font-semibold text-foreground">确定性路由</strong><span className="mt-1 block text-muted-foreground">Alias 到凭证全链路</span></div>
              <div className="pl-4"><strong className="block font-semibold text-foreground">边界清晰</strong><span className="mt-1 block text-muted-foreground">数据面与控制面隔离</span></div>
            </div>
          </div>
        </div>

        <footer className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-success" />
          Data plane protected · Control plane isolated
        </footer>
      </section>

      <section className="flex min-h-dvh items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[440px] rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <BrandMark className="h-5 w-5" />
            </div>
            <div><strong className="block text-sm font-semibold">ModelGate</strong><span className="text-[10px] text-muted-foreground">Gateway Control</span></div>
          </div>

          <p className="text-xs font-medium text-primary">Control plane access</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight">欢迎回来</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">使用控制台账号登录。数据面 Router Token 无法用于这里。</p>

          {sessionNotice && (
            <div role="status" className="mt-5 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2.5 text-sm text-warning">
              {sessionNotice}
            </div>
          )}

          {oidcError && (
            <div id="oidc-login-error" role="alert" aria-live="polite" className="mt-5 rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
              {oidcError}
            </div>
          )}

          {oidcEnabled && (
            <div className="mt-7">
              <Button type="button" size="lg" className="h-10 w-full" onClick={handleOidcLogin}>
                <Fingerprint className="h-4 w-4" />
                {authMethods?.oidc.label.trim() || '企业单点登录'}
              </Button>
              {passwordEnabled && (
                <div className="mt-5 flex items-center gap-3 text-[11px] text-muted-foreground" aria-hidden="true">
                  <div className="h-px flex-1 bg-border" />
                  <span>或使用密码</span>
                  <div className="h-px flex-1 bg-border" />
                </div>
              )}
            </div>
          )}

          {passwordEnabled && <form onSubmit={handleSubmit} className={oidcEnabled ? 'mt-5 space-y-5' : 'mt-7 space-y-5'}>
            <div className="space-y-2">
              <Label htmlFor="username" className="text-xs font-medium">用户名</Label>
              <div className="relative">
                <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="username" value={username} onChange={(event) => { setUsername(event.target.value); setError('') }} disabled={loading} autoComplete="username" autoFocus={!username} aria-invalid={!!error} aria-describedby={error ? 'login-error' : undefined} placeholder="请输入用户名" className="h-10 bg-background pl-9" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs font-medium">密码</Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => { setPassword(event.target.value); setError('') }} onKeyDown={(event) => setCapsLock(event.getModifierState('CapsLock'))} onKeyUp={(event) => setCapsLock(event.getModifierState('CapsLock'))} disabled={loading} autoComplete="current-password" autoFocus={!!username} aria-invalid={!!error} aria-describedby={error ? 'login-error' : capsLock ? 'caps-lock-warning' : undefined} placeholder="请输入密码" className="h-10 bg-background pl-9 pr-10" />
                <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? '隐藏密码' : '显示密码'} className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {capsLock && <p id="caps-lock-warning" className="text-xs text-warning">大写锁定已开启</p>}
              {error && <p id="login-error" role="alert" aria-live="polite" className="rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2.5 text-sm text-destructive">{error}</p>}
            </div>

            <Button type="submit" size="lg" className="h-10 w-full" disabled={loading}>
              {loading ? '正在登录…' : '登录'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
            <p className="flex items-start justify-center gap-2 text-center text-[11px] leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />会话凭据存储于 HttpOnly Cookie，写操作受 CSRF 与同源策略保护。</p>
          </form>}
          {!passwordEnabled && !oidcEnabled && (
            <p role="status" className="mt-7 rounded-lg border border-warning/30 bg-warning/10 px-3 py-3 text-center text-sm text-warning">
              当前实例未启用可用的登录方式，请联系管理员。
            </p>
          )}
        </div>
      </section>
    </main>
  )
}
