import { cn } from "@/lib/utils"

/**
 * Initials from a display name: first letter of first and last word,
 * skipping leading non-letters (emoji/symbols). Single word → one letter.
 */
export function initialsFor(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}]+/u, ""))
    .filter(Boolean)
  if (words.length === 0) return "?"
  const first = [...words[0]][0]?.toUpperCase() ?? "?"
  if (words.length === 1) return first
  const last = [...words[words.length - 1]][0]?.toUpperCase() ?? ""
  return first + last
}

export function Avatar({
  name,
  size = 28,
  className,
}: {
  name: string
  size?: number
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "bg-muted text-foreground inline-flex shrink-0 items-center justify-center rounded-full border text-[11px] font-medium",
        className,
      )}
      style={{ width: size, height: size }}
    >
      {initialsFor(name)}
    </span>
  )
}
