import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from './Skeleton'
import { Sparkline } from './Sparkline'
import { AnimatedNumber } from './AnimatedNumber'
import { type LucideIcon } from 'lucide-react'

interface MetricCardProps {
  title: string
  value: string | number
  description?: string
  icon?: LucideIcon
  trend?: { value: number; label: string }
  sparkline?: number[]
  loading?: boolean
  className?: string
}

export function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  trend,
  sparkline,
  loading,
  className,
}: MetricCardProps) {
  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-4 sm:p-5">
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-28" />
              <Skeleton className="h-3 w-36" />
            </div>
            <Skeleton className="h-8 w-8 shrink-0 rounded-md" />
          </div>
        </CardContent>
      </Card>
    )
  }

  const numericValue = typeof value === 'number' ? value : undefined

  return (
    <Card
      className={cn(
        'group transition-colors hover:border-slate-300 dark:hover:border-slate-600',
        className,
      )}
    >
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="whitespace-nowrap text-xs font-medium text-muted-foreground sm:text-sm">{title}</p>
                <div className="mt-2 whitespace-nowrap text-xl font-semibold leading-tight tabular-nums tracking-tight sm:text-2xl">
                  {numericValue !== undefined ? (
                    <AnimatedNumber value={numericValue} />
                  ) : (
                    value
                  )}
                </div>
              </div>
              {sparkline && sparkline.length > 0 && (
                <Sparkline data={sparkline} width={52} height={28} className="hidden shrink-0 opacity-70 xl:block" />
              )}
            </div>

            {(description || trend) && (
              <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                {trend && (
                  <span
                    className={cn(
                      'inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium',
                      trend.value >= 0
                        ? 'bg-success/10 text-success'
                        : 'bg-destructive/10 text-destructive',
                    )}
                  >
                    {trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}%
                  </span>
                )}
                <span className="min-w-0 break-words">{trend?.label || description}</span>
              </p>
            )}
          </div>
          {Icon && (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
              <Icon className="h-4 w-4" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
