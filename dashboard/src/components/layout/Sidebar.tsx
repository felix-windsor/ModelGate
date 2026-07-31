import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAppStore, useAuthStore } from '@/stores'
import { NAV_SECTIONS, navItemsForRole } from '@/lib/constants'
import { api } from '@/lib/api-client'
import { useQuery } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  KeyRound,
  Users,
  Gauge,
  Boxes,
  ScrollText,
  Settings,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip'
import { BrandMark } from '@/components/brand/BrandMark'

const iconMap: Record<string, React.ElementType> = {
  LayoutDashboard,
  KeyRound,
  Users,
  Gauge,
  Boxes,
  ScrollText,
  Settings,
}

interface SidebarProps {
  onNavigate?: () => void
  mobile?: boolean
}

export function Sidebar({ onNavigate, mobile = false }: SidebarProps) {
  const collapsed = useAppStore((s) => s.sidebarCollapsed)
  const toggle = useAppStore((s) => s.toggleSidebar)
  const role = useAuthStore((s) => s.currentUser?.role)
  const location = useLocation()
  const isCollapsed = mobile ? false : collapsed
  const navItems = navItemsForRole(role)
  const { data: liveness, isError: livenessError } = useQuery({
    queryKey: ['gateway-liveness'],
    queryFn: () => api.get<{ status: string }>('/livez'),
    refetchInterval: 30_000,
    staleTime: 10_000,
    retry: 1,
  })
  const connected = !livenessError && liveness?.status === 'ok'

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        aria-label="主导航"
        className={cn(
          'flex h-screen flex-col border-r border-sidebar-border bg-sidebar/95 text-sidebar-foreground transition-all duration-200',
          isCollapsed ? 'w-[72px]' : mobile ? 'w-64' : 'w-64',
        )}
      >
        {/* Logo */}
        <div className="flex h-[72px] items-center gap-3 border-b border-sidebar-border px-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px_10px_10px_3px] bg-[#193a2f] text-[#eef5f0] shadow-sm dark:bg-primary dark:text-primary-foreground">
            <BrandMark className="h-5 w-5" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <span className="block text-[15px] font-bold tracking-tight">ModelGate</span>
              <span className="mt-0.5 block text-[9px] text-sidebar-foreground/45">Gateway Control</span>
            </div>
          )}
          {mobile && (
            <Button variant="ghost" size="icon" onClick={onNavigate} className="ml-auto h-8 w-8" aria-label="关闭导航菜单">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 py-4">
          <nav className="flex flex-col gap-4 px-3">
            {NAV_SECTIONS.map((section) => {
              const sectionItems = navItems.filter((item) => item.section === section)
              if (sectionItems.length === 0) return null
              return (
                <div key={section} className="space-y-1">
                  {!isCollapsed && (
                    <p className="px-2.5 pb-1 text-[9px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/38">
                      {section}
                    </p>
                  )}
                  {sectionItems.map((item) => {
              const Icon = iconMap[item.icon]
              const isActive =
                location.pathname === item.path ||
                (item.path !== '/dashboard' && location.pathname.startsWith(item.path))

              const link = (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onNavigate}
                  className={cn(
                    'group relative flex h-10 items-center gap-3 rounded-lg px-2.5 text-[13px] font-medium transition-all duration-150',
                    isActive
                      ? 'bg-sidebar-accent text-sidebar-primary shadow-[inset_2px_0_0_var(--sidebar-primary)]'
                      : 'text-sidebar-foreground/62 hover:bg-card/45 hover:text-sidebar-foreground',
                  )}
                >
                  {Icon && (
                    <Icon
                      className={cn(
                        'h-[17px] w-[17px] shrink-0 transition-colors',
                        isActive ? 'text-sidebar-primary' : 'text-sidebar-foreground/50 group-hover:text-sidebar-foreground/80',
                      )}
                    />
                  )}
                  {!isCollapsed && <span>{item.label}</span>}
                </NavLink>
              )

              if (isCollapsed) {
                return (
                  <Tooltip key={item.path}>
                    <TooltipTrigger asChild>{link}</TooltipTrigger>
                    <TooltipContent side="right" sideOffset={8}>
                      {item.label}
                    </TooltipContent>
                  </Tooltip>
                )
              }

              return link
                  })}
                </div>
              )
            })}
          </nav>
        </ScrollArea>

        <Separator className="opacity-50" />

        {/* Status indicator + collapse toggle */}
        <div className="flex items-center justify-between p-3">
          {!isCollapsed && (
            <Link
              to="/settings"
              onClick={onNavigate}
              className="flex min-w-0 items-center gap-2 rounded-lg px-1 py-1.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
              title={connected ? '网关健康检查正常，打开设置与诊断' : '暂时无法确认网关状态，打开设置与诊断'}
            >
              <span className={cn('h-2 w-2 shrink-0 rounded-full ring-4 ring-current/10', connected ? 'bg-emerald-500 text-emerald-500' : livenessError ? 'bg-rose-500 text-rose-500' : 'bg-amber-500 text-amber-500')} />
              <span className="truncate">{connected ? '网关已连接' : livenessError ? '连接异常' : '正在检查'}</span>
            </Link>
          )}
          {!mobile && (
            <Button variant="ghost" size="icon" onClick={toggle} className="h-8 w-8 shrink-0" aria-label={isCollapsed ? '展开侧栏' : '收起侧栏'}>
              {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </Button>
          )}
        </div>
      </aside>
    </TooltipProvider>
  )
}
