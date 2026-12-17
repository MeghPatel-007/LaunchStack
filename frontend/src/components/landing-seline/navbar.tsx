import Link from "next/link"
import { Flame } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ThemeSwitch } from "@/components/landing-seline/theme-switch"

const NAV_ITEMS = [
  { label: "Product", href: "#solution" },
  { label: "Workflow", href: "#how" },
  { label: "Evidence", href: "#evidence" },
  { label: "FAQ", href: "#faq" },
]

export function LandingNavbar() {
  return (
    <header className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-6">
      <Link href="#top" className="flex items-center gap-2">
        <Flame className="text-foreground size-[18px]" aria-hidden />
        <span className="text-[15px] font-medium">LaunchStack</span>
      </Link>
      <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="text-muted-foreground hover:text-foreground px-3 text-sm"
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-3">
        <ThemeSwitch />
        <Button
          variant="outline"
          nativeButton={false}
          className="rounded-full px-4"
          render={<Link href="/auth/sign-in" />}
        >
          Log in
        </Button>
        <Button
          nativeButton={false}
          className="shadow-btn rounded-full px-4"
          render={<Link href="/auth/sign-up" />}
        >
          Get started
        </Button>
      </div>
    </header>
  )
}
