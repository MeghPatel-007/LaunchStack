"use client"

import * as React from "react"
import { Bell, Search } from "lucide-react"
import { useParams, usePathname } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { CommandSearch } from "@/components/command-search"
import { ModeToggle } from "@/components/mode-toggle"
import { NotificationsPanel } from "@/components/notifications-panel"

function breadcrumbLabel(pathname: string): string {
  const clean = pathname.replace(/\/$/, "")
  const segments = clean.split("/").filter(Boolean)
  // /dashboard/:id[/section[/...]]
  if (segments.length <= 2) return "Dashboard"
  const section = segments[2]
  return section ? section.charAt(0).toUpperCase() + section.slice(1) : "Dashboard"
}

export function SiteHeader() {
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [notificationsOpen, setNotificationsOpen] = React.useState(false)
  const pathname = usePathname()
  const { id } = useParams<{ id: string }>()
  const base = `/dashboard/${id}`
  const onNotifications =
    pathname === `${base}/settings/notifications`

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setSearchOpen((open) => !open)
      }
    }

    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  return (
    <>
      <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b border-dashed group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
        <div className="flex w-full items-center gap-1 px-4 py-3 lg:gap-2 lg:px-6">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mx-2 data-vertical:self-center data-vertical:h-4"
          />
          <span className="text-muted-foreground hidden text-[11px] font-medium tracking-wide uppercase md:block">
            Workspace / {breadcrumbLabel(pathname)}
          </span>
          <div className="ml-auto max-w-sm flex-1">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setSearchOpen(true)}
              className="text-muted-foreground hover:text-foreground h-9 w-full justify-start gap-2 rounded-none border-x-0 border-t-0 border-b border-input px-0 shadow-none hover:bg-transparent"
            >
              <Search className="size-4 shrink-0" />
              <span className="text-sm font-light">Search…</span>
              <kbd className="text-muted-foreground ml-auto font-mono text-[11px]">
                ⌘K
              </kbd>
            </Button>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              aria-label="Notifications"
              aria-current={onNotifications ? "page" : undefined}
              className="relative inline-flex items-center justify-center size-8 rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              onClick={() => setNotificationsOpen(true)}
            >
              <Bell className="size-4" />
            </button>
            <ModeToggle />
          </div>
        </div>
      </header>
      <NotificationsPanel
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        id={id}
      />
      <CommandSearch open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  )
}
