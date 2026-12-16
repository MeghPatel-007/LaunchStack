import { cn } from "@/lib/utils"

/** Seline progress: stone track, cyan-signal fill. */
export function ProgressBar({
  pct,
  className,
}: {
  pct: number
  className?: string
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(pct)))
  return (
    <div
      className={cn("bg-border relative h-2 rounded-full", className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="bg-primary h-2 rounded-full"
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}
