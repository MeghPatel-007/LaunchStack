export function Mascot({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 72"
      className={className ?? "text-foreground h-16 w-14"}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
      style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.25))" }}
    >
      <path d="M32 4 C16 4 8 18 8 34 L8 68 L56 68 L56 34 C56 18 48 4 32 4 Z" />
      <circle cx="32" cy="34" r="11" />
      <circle cx="28" cy="33" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="36" cy="33" r="1.6" fill="currentColor" stroke="none" />
      <path d="M28 42 Q32 45 36 42" />
    </svg>
  )
}
