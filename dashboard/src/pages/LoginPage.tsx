import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, KeyRound, LockKeyhole, Server, ShieldCheck, UserRound } from 'lucide-react'
import { BrandMark } from '@/components/brand/BrandMark'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/stores'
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

function safeReturnPath(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/login')) return ''
  return value
}

export function LoginPage() {
  const [username, setUsername] = useState(() => readLocalValue(
    BRAND_STORAGE_KEYS.lastUsername,
    LEGACY_BRAND_STORAGE_KEYS.lastUsername,
  ))
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [capsLock, setCapsLock] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sessionNotice] = useState(() => consumeSessionValue(
    BRAND_STORAGE_KEYS.authNotice,
    LEGACY_BRAND_STORAGE_KEYS.authNotice,
  ))
  const [storedReturnTo] = useState(() => consumeSessionValue(
    BRAND_STORAGE_KEYS.returnTo,
    LEGACY_BRAND_STORAGE_KEYS.returnTo,
  ))
  const login = useAuthStore((state) => state.login)
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: { pathname?: string; search?: string; hash?: string } } | null)?.from
  const locationReturnTo = from?.pathname ? `${from.pathname}${from.search || ''}${from.hash || ''}` : ''
  const returnTo = safeReturnPath(locationReturnTo) || safeReturnPath(storedReturnTo) || '/dashboard'

  useEffect(() => {
    try {
      window.sessionStorage.removeItem(BRAND_STORAGE_KEYS.authNotice)
      window.sessionStorage.removeItem(BRAND_STORAGE_KEYS.returnTo)
    } catch {
      // Session storage can be unavailable in hardened browser contexts.
    }
  }, [])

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
    <main className="grid min-h-dvh bg-[#f4f2ec] lg:grid-cols-[1.08fr_0.92fr]">
      <section className="relative hidden min-h-dvh flex-col overflow-hidden bg-[#10271f] px-10 py-8 text-[#eef5f0] lg:flex xl:px-14 xl:py-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_8%,rgba(100,169,134,0.28),transparent_36%),linear-gradient(to_right,rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] [background-size:auto,52px_52px,52px_52px]" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[11px_11px_11px_4px] bg-[#dfeae3] text-[#16392b]">
            <BrandMark className="h-6 w-6" />
          </div>
          <div>
            <strong className="block text-sm">ModelGate</strong>
            <span className="mt-0.5 block text-[9px] text-[#87a295]">Gateway Control</span>
          </div>
        </div>

        <div className="relative my-auto max-w-2xl">
          <p className="font-mono text-[9px] font-medium tracking-[0.2em] text-[#709481]">SELF-HOSTED LLM GATEWAY</p>
          <h1 className="mt-5 font-[Playfair_Display,Noto_Sans_SC,serif] text-5xl font-semibold leading-[1.16] tracking-[-0.04em] xl:text-[3.5rem]">
            让每一次模型调用<br />都有迹可循。
          </h1>
          <p className="mt-6 max-w-xl text-sm leading-7 text-[#a8bdb2]">
            确定性路由、协议转换、配额治理与运行可观测性，在同一个可信控制面中完成。
          </p>
          <div className="mt-10 flex items-center gap-3 text-[10px] text-[#8ca79a]">
            <span className="flex items-center gap-2 rounded-lg border border-[#315044] px-4 py-3"><Server className="h-4 w-4" />Client</span>
            <i className="not-italic text-[#557467]">→</i>
            <span className="flex items-center gap-2 rounded-lg border border-[#74a98d] bg-[#1e3b30] px-4 py-3 text-[#d4e5dc]"><LockKeyhole className="h-4 w-4" />ModelGate</span>
            <i className="not-italic text-[#557467]">→</i>
            <span className="flex items-center gap-2 rounded-lg border border-[#315044] px-4 py-3"><KeyRound className="h-4 w-4" />Provider</span>
          </div>
        </div>

        <footer className="relative font-mono text-[8px] tracking-[0.15em] text-[#668174]">
          Data plane protected · Control plane isolated
        </footer>
      </section>

      <section className="flex min-h-dvh items-center justify-center px-6 py-12 sm:px-10">
        <div className="w-full max-w-[390px]">
          <p className="font-mono text-[9px] font-medium tracking-[0.18em] text-[#8f9189]">CONTROL PLANE ACCESS</p>
          <h2 className="mt-3 font-[Playfair_Display,Noto_Sans_SC,serif] text-3xl font-semibold tracking-[-0.03em] text-[#20231f]">欢迎回来</h2>
          <p className="mt-2 text-xs leading-6 text-[#7e8078]">使用控制台账号登录。数据面 Router Token 无法用于这里。</p>

          {sessionNotice && (
            <div role="status" className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
              {sessionNotice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-[11px] font-semibold text-[#555850]">用户名</Label>
              <div className="relative">
                <UserRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#979990]" />
                <Input id="username" value={username} onChange={(event) => { setUsername(event.target.value); setError('') }} disabled={loading} autoComplete="username" autoFocus={!username} aria-invalid={!!error} aria-describedby={error ? 'login-error' : undefined} placeholder="请输入用户名" className="h-12 border-[#d4d1c8] bg-[#fffefa] pl-10 text-sm" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-[11px] font-semibold text-[#555850]">密码</Label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#979990]" />
                <Input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => { setPassword(event.target.value); setError('') }} onKeyDown={(event) => setCapsLock(event.getModifierState('CapsLock'))} onKeyUp={(event) => setCapsLock(event.getModifierState('CapsLock'))} disabled={loading} autoComplete="current-password" autoFocus={!!username} aria-invalid={!!error} aria-describedby={error ? 'login-error' : capsLock ? 'caps-lock-warning' : undefined} placeholder="请输入密码" className="h-12 border-[#d4d1c8] bg-[#fffefa] pl-10 pr-11 text-sm" />
                <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? '隐藏密码' : '显示密码'} className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#8f9189] hover:bg-[#eeece6] hover:text-[#285f49] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#67917d]/30">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {capsLock && <p id="caps-lock-warning" className="text-xs text-amber-700">大写锁定已开启</p>}
              {error && <p id="login-error" role="alert" aria-live="polite" className="rounded-lg border border-[#dfbdb5] bg-[#f0dfdb] px-3 py-2.5 text-sm text-[#9a4f44]">{error}</p>}
            </div>

            <Button type="submit" size="lg" className="h-12 w-full bg-[#1d4d39] text-sm text-white hover:bg-[#285f49]" disabled={loading}>
              {loading ? '正在登录…' : '登录'}
              {!loading && <ArrowRight className="h-4 w-4" />}
            </Button>
            <p className="flex items-center justify-center gap-2 text-center text-[10px] leading-5 text-[#969890]"><ShieldCheck className="h-3.5 w-3.5" />会话凭据存储于 HttpOnly Cookie，写操作受 CSRF 与同源策略保护。</p>
          </form>
        </div>
      </section>
    </main>
  )
}
