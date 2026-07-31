import { create } from 'zustand'
import {
  BRAND_STORAGE_KEYS,
  LEGACY_BRAND_STORAGE_KEYS,
  readMigratedStorage,
} from '@/lib/brand-storage'

type Theme = 'light' | 'dark' | 'system'

interface AppState {
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  theme: Theme
  setTheme: (theme: Theme) => void
}

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(theme: Theme) {
  const resolved = theme === 'system' ? getSystemTheme() : theme
  document.documentElement.classList.toggle('dark', resolved === 'dark')
}

function savedTheme(): Theme {
  const value = readMigratedStorage(
    window.localStorage,
    BRAND_STORAGE_KEYS.theme,
    LEGACY_BRAND_STORAGE_KEYS.theme,
  )
  return value === 'light' || value === 'dark' || value === 'system' ? value : 'system'
}

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  theme: savedTheme(),
  setTheme: (theme) => {
    localStorage.setItem(BRAND_STORAGE_KEYS.theme, theme)
    applyTheme(theme)
    set({ theme })
  },
}))

// Apply theme on load
applyTheme(savedTheme())

// Listen for system theme changes
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  const theme = useAppStore.getState().theme
  if (theme === 'system') applyTheme('system')
})
