import { BRAND_STORAGE_KEYS, LEGACY_BRAND_STORAGE_KEYS, readMigratedStorage } from './brand-storage'

const CHUNK_RELOAD_GUARD_MS = 30_000
const CHUNK_LOAD_ERROR_PATTERNS = [
  'failed to fetch dynamically imported module',
  'error loading dynamically imported module',
  'importing a module script failed',
  'unable to preload css',
]

export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error || '')
  const normalized = message.toLowerCase()
  return CHUNK_LOAD_ERROR_PATTERNS.some((pattern) => normalized.includes(pattern))
}

export function reloadWithFreshAssets(): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  url.searchParams.set('__modelgate_reload', Date.now().toString(36))
  window.location.replace(url.toString())
}

export function installChunkRecovery(): void {
  if (typeof window === 'undefined') return

  window.addEventListener('vite:preloadError', (event) => {
    const now = Date.now()
    let lastReloadAt = 0
    try {
      lastReloadAt = Number(readMigratedStorage(
        window.sessionStorage,
        BRAND_STORAGE_KEYS.chunkReloadAt,
        LEGACY_BRAND_STORAGE_KEYS.chunkReloadAt,
      ) || 0)
    } catch {
      // Hardened browser modes can deny session storage.
    }
    if (Number.isFinite(lastReloadAt) && now - lastReloadAt < CHUNK_RELOAD_GUARD_MS) return

    event.preventDefault()
    try {
      window.sessionStorage.setItem(BRAND_STORAGE_KEYS.chunkReloadAt, String(now))
    } catch {
      // A cache-busted reload can still recover without the loop guard.
    }
    reloadWithFreshAssets()
  })
}
