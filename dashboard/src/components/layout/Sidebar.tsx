import { Link, NavLink, useLocation } from 'react-router'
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
  ShieldCheck,
  Scale,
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
  ShieldCheck,
  Scale,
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
          'flex h-screen flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-all duration-200',
          isCollapsed ? 'w-12' : mobile ? 'w-[240px]' : 'w-52',
        )}
      >
        {/* Logo */}
        <div className={cn('flex h-[64px] items-center border-b border-sidebar-border', isCollapsed ? 'justify-center px-2' : 'gap-2.5 px-3')}>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
            <BrandMark className="h-[18px] w-[18px]" />
          </div>
          {!isCollapsed && (
            <div className="min-w-0">
              <span className="block text-[14px] font-semibold tracking-tight text-foreground">ModelGate</span>
              <span className="mt-0.5 block text-[9px] text-muted-foreground">Gateway Control</span>
            </div>
          )}
          {mobile && (
            <Button variant="ghost" size="icon" onClick={onNavigate} className="ml-auto h-8 w-8" aria-label="关闭导航菜单">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 py-3">
          <nav className={cn('flex flex-col gap-4', isCollapsed ? 'px-1.5' : 'px-2')}>
            {NAV_SECTIONS.map((section) => {
              const sectionItems = navItems.filter((item) => item.section === section)
              if (sectionItems.length === 0) return null
              return (
                <div key={section} className="space-y-1">
                  {!isCollapsed && (
                    <p className="px-2 pb-1 text-[11px] font-medium text-muted-foreground">{section}</p>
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
                    'group relative flex h-9 items-center rounded-md text-[13px] font-medium transition-colors duration-150',
                    isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-2',
                    isActive
                      ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                      : 'text-sidebar-foreground/75 hover:bg-muted hover:text-foreground',
                  )}
                >
                  {Icon && (
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0 transition-colors',
                        isActive ? 'text-sidebar-primary' : 'text-sidebar-foreground/55 group-hover:text-foreground',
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
        <div className={cn('flex items-center', isCollapsed ? 'justify-center p-2' : 'justify-between p-2')}>
          {!isCollapsed && (
            <Link
              to="/settings"
              onClick={onNavigate}
              className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              title={connected ? '网关健康检查正常，打开设置与诊断' : '暂时无法确认网关状态，打开设置与诊断'}
            >
              <span className={cn('h-2 w-2 shrink-0 rounded-full', connected ? 'bg-success' : livenessError ? 'bg-destructive' : 'bg-warning')} />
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
