import * as React from "react"
import { cn } from "@/lib/utils"

const Badge = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning'
  }
>(({ className, variant = 'default', ...props }, ref) => {
  const variants: Record<string, string> = {
    default: "border-primary/20 bg-primary/10 text-[#0369a1] dark:text-sky-300",
    secondary: "border-border bg-secondary text-secondary-foreground",
    destructive: "border-destructive/20 bg-destructive/10 text-destructive",
    outline: "border-border bg-card text-foreground",
    success: "border-success/20 bg-success/10 text-green-700 dark:text-green-300",
    warning: "border-warning/20 bg-warning/10 text-amber-700 dark:text-amber-300",
  }

  return (
    <div
      ref={ref}
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
        variants[variant],
        className
      )}
      {...props}
    />
  )
})
Badge.displayName = "Badge"

export { Badge }
