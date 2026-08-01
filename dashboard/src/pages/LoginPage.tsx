import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores'
import { authService, type AuthMethods } from '@/services/auth.service'
import {
  buildOidcStartUrl,
  oidcErrorMessage,
  safeReturnPath,
  withoutOidcError,
} from '@/features/auth/login-auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { BrandMark } from '@/components/brand/BrandMark'
import {
  BRAND_STORAGE_KEYS,
  LEGACY_BRAND_STORAGE_KEYS,
  consumeMigratedStorage,
  readMigratedStorage,
} from '@/lib/brand-storage'
import {
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  ShieldCheck,
  UserRound,
} from 'lucide-react'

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
  const login = useAuthStore((s) => s.login)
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
        // Keep password login available when capability discovery is temporarily unavailable.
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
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
    <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-8 sm:px-8">
      <Card className="grid min-h-[560px] w-full max-w-[1120px] overflow-hidden shadow-lg lg:min-h-[680px] lg:grid-cols-[1.1fr_0.9fr]">
        <div className="relative hidden min-h-[680px] overflow-hidden border-r bg-muted/70 text-foreground lg:block">
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_31px,var(--border)_32px),linear-gradient(to_bottom,transparent_31px,var(--border)_32px)] opacity-35 [background-size:32px_32px]" />
          <div className="relative flex min-h-[680px] flex-col p-10 xl:p-12">
            <header className="flex items-start justify-between gap-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                  <BrandMark className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-base font-semibold">ModelGate</p>
                  <p className="text-xs text-muted-foreground">Gateway Control</p>
                </div>
              </div>
              <div className="rounded-md border bg-card px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                control plane
              </div>
            </header>

            <section className="mt-20 max-w-[390px]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">Route · Govern · Observe</p>
              <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-tight xl:text-4xl">
                模型自由接入，<br />
                <span className="text-primary">治理始终统一。</span>
              </h2>
              <p className="mt-4 max-w-[340px] text-sm leading-6 text-muted-foreground">
                在同一条安全边界内连接客户端、策略与 Provider，让每一次模型调用可控、可查、可结算。
              </p>
            </section>

            <footer className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4 text-[11px] font-medium text-muted-foreground">
              <span>OpenAI-compatible</span>
              <span className="h-1 w-1 rounded-full bg-primary" />
              <span>Anthropic-compatible</span>
              <span className="h-1 w-1 rounded-full bg-chart-2" />
              <span>Provider Governance</span>
            </footer>
          </div>
        </div>

        <div className="flex min-h-[560px] items-center justify-center bg-card px-7 py-10 sm:px-10 lg:min-h-[680px]">
          <div className="w-full max-w-[360px]">
            <CardHeader className="items-center px-0 pb-7 text-center">
              <div className="mb-3.5 flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-primary">
                <BrandMark className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">ModelGate Console</p>
                <h1 className="text-2xl font-semibold tracking-tight">登录控制台</h1>
                <p className="text-sm text-muted-foreground">使用管理员账户或企业身份进入网关</p>
              </div>
            </CardHeader>

            <CardContent className="px-0">
              {sessionNotice && (
                <div role="status" className="mb-5 rounded-md border border-warning/25 bg-warning/10 px-3 py-2.5 text-xs leading-5 text-warning">
                  {sessionNotice}
                </div>
              )}
              {oidcError && (
                <div id="oidc-login-error" role="alert" aria-live="polite" className="mb-5 rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2.5 text-xs leading-5 text-destructive">
                  {oidcError}
                </div>
              )}
              {oidcEnabled && (
                <div className={passwordEnabled ? 'mb-5' : ''}>
                  <Button
                    type="button"
                    size="lg"
                    onClick={handleOidcLogin}
                    className="h-11 w-full text-sm font-semibold"
                  >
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
              {passwordEnabled && (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="username" className="text-xs font-medium">用户名</Label>
                    <div className="relative">
                      <UserRound className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="username"
                        type="text"
                        placeholder="请输入用户名"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        disabled={loading}
                        autoComplete="username"
                        autoFocus={!username}
                        aria-invalid={!!error}
                        aria-describedby={error ? 'login-error' : undefined}
                        className="h-10 pl-9 pr-4 text-sm"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-xs font-medium">密码</Label>
                    <div className="relative">
                      <KeyRound className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="请输入密码"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyDown={(e) => setCapsLock(e.getModifierState('CapsLock'))}
                        onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
                        disabled={loading}
                        autoComplete="current-password"
                        autoFocus={!!username}
                        aria-invalid={!!error}
                        aria-describedby={error ? 'login-error' : capsLock ? 'caps-lock-warning' : undefined}
                        className="h-10 pl-9 pr-10 text-sm"
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                        onClick={() => setShowPassword((current) => !current)}
                        aria-label={showPassword ? '隐藏密码' : '显示密码'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {capsLock && (
                      <p id="caps-lock-warning" className="text-xs text-warning">大写锁定已开启</p>
                    )}
                    {error && (
                      <p id="login-error" role="alert" aria-live="polite" className="rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2.5 text-xs leading-5 text-destructive">
                        {error}
                      </p>
                    )}
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    aria-busy={loading}
                    className="mt-2 h-10 w-full text-sm font-medium"
                    disabled={loading}
                  >
                    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                    {loading ? '正在登录…' : '登录'}
                  </Button>
                  <div className="flex items-center gap-3 pt-4 text-xs text-border">
                    <div className="h-px flex-1 bg-border" />
                    <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                    <div className="h-px flex-1 bg-border" />
                  </div>
                  <p className="text-center text-[11px] text-muted-foreground">连接当前实例 · 安全会话鉴权</p>
                </form>
              )}
              {!passwordEnabled && !oidcEnabled && (
                <p role="status" className="rounded-md border border-warning/25 bg-warning/10 px-3 py-3 text-center text-xs leading-5 text-warning">
                  当前实例未启用可用的登录方式，请联系管理员。
                </p>
              )}
              {!passwordEnabled && oidcEnabled && (
                <p className="mt-4 text-center text-[11px] text-muted-foreground">将通过企业身份提供方完成安全认证</p>
              )}
            </CardContent>
          </div>
        </div>
      </Card>
    </main>
  )
}
