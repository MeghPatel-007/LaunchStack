import { cn } from "@/lib/utils"

export type StatusKind =
  | "done"
  | "progress"
  | "todo"
  | "blocked"
  | "pending"
  | "backlog"

const KIND_STYLES: Record<StatusKind, string> = {
  done: "border-transparent bg-primary text-primary-foreground",
  progress: "border-cyan-edge/60 text-cyan-edge",
  todo: "border-border text-muted-foreground",
  pending: "border-border text-muted-foreground",
  backlog: "border-border text-muted-foreground",
  blocked: "border-destructive/50 text-destructive",
}

export function StatusBadge({
  kind,
  label,
  className,
}: {
  kind: StatusKind
  label: string
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-[11px] font-medium tracking-wide uppercase",
        KIND_STYLES[kind],
        className,
      )}
    >
      {label}
    </span>
  )
}
