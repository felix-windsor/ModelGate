import { cn } from '@/lib/utils'

interface StatusBadgeProps {
  status: string
  className?: string
}

const statusConfig: Record<string, { label: string; className: string }> = {
  active: { label: '活跃', className: 'border-success/25 bg-success/10 text-success' },
  disabled: { label: '禁用', className: 'border-border bg-muted text-muted-foreground' },
  suspended: { label: '已暂停', className: 'border-destructive/25 bg-destructive/10 text-destructive' },
  success: { label: '成功', className: 'border-success/25 bg-success/10 text-success' },
  error: { label: '错误', className: 'border-destructive/25 bg-destructive/10 text-destructive' },
  timeout: { label: '超时', className: 'border-warning/25 bg-warning/10 text-warning' },
  healthy: { label: '健康', className: 'border-success/25 bg-success/10 text-success' },
  degraded: { label: '降级', className: 'border-warning/25 bg-warning/10 text-warning' },
  cooldown: { label: '冷却', className: 'border-cooldown/25 bg-cooldown/10 text-cooldown' },
  down: { label: '离线', className: 'border-destructive/25 bg-destructive/10 text-destructive' },
  inactive: { label: '未激活', className: 'border-border bg-muted text-muted-foreground' },
  revoked: { label: '已吊销', className: 'border-destructive/25 bg-destructive/10 text-destructive' },
  pending_second_approval: { label: '待第二人审批', className: 'border-warning/25 bg-warning/10 text-warning' },
  approved: { label: '已双人批准', className: 'border-info/25 bg-info/10 text-info' },
  applied: { label: '已应用', className: 'border-success/25 bg-success/10 text-success' },
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status] || { label: status, className: 'border-border bg-muted text-muted-foreground' }

  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded border px-2 text-[10px] font-medium",
        config.className,
        className
      )}
    >
      {config.label}
    </span>
  )
}
