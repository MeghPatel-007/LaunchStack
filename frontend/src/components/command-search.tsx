"use client"

import { useParams, useRouter } from "next/navigation"
import {
  Search,
  LayoutDashboard,
  CheckSquare,
  FolderKanban,
  Users,
  Activity,
  Shield,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"

interface SearchItem {
  title: string
  url: string
  group: string
  icon?: LucideIcon
}

interface CommandSearchProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandSearch({ open, onOpenChange }: CommandSearchProps) {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()
  const base = `/dashboard/${id}`
  const href = (url: string) =>
    url === "" ? base : url.startsWith("/") ? url : `${base}/${url}`

  const searchItems: SearchItem[] = [
    {
      title: "Dashboard",
      url: "",
      group: "Workspace",
      icon: LayoutDashboard,
    },
    { title: "Projects", url: "projects", group: "Workspace", icon: FolderKanban },
    { title: "Tasks", url: "tasks", group: "Workspace", icon: CheckSquare },
    { title: "Members", url: "members", group: "Workspace", icon: Users },
    { title: "Activity", url: "activity", group: "Workspace", icon: Activity },

    {
      title: "Sign In",
      url: "/auth/sign-in",
      group: "Auth Pages",
      icon: Shield,
    },
    {
      title: "Sign Up",
      url: "/auth/sign-up",
      group: "Auth Pages",
      icon: Shield,
    },
    {
      title: "Forgot Password",
      url: "/auth/forgot-password",
      group: "Auth Pages",
      icon: Shield,
    },

    {
      title: "Unauthorized",
      url: "/auth/errors/unauthorized",
      group: "Errors",
      icon: AlertTriangle,
    },
    {
      title: "Forbidden",
      url: "/auth/errors/forbidden",
      group: "Errors",
      icon: AlertTriangle,
    },
    {
      title: "Not Found",
      url: "/auth/errors/not-found",
      group: "Errors",
      icon: AlertTriangle,
    },
    {
      title: "Internal Server Error",
      url: "/auth/errors/internal-server-error",
      group: "Errors",
      icon: AlertTriangle,
    },
    {
      title: "Under Maintenance",
      url: "/auth/errors/under-maintenance",
      group: "Errors",
      icon: AlertTriangle,
    },
  ]

  const groupedItems = searchItems.reduce(
    (acc, item) => {
      if (!acc[item.group]) {
        acc[item.group] = []
      }
      acc[item.group].push(item)
      return acc
    },
    {} as Record<string, SearchItem[]>
  )

  const handleSelect = (url: string) => {
    router.push(url)
    onOpenChange(false)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Command Search"
      description="Search pages and settings"
      className="sm:max-w-[640px]"
    >
      <Command>
        <CommandInput placeholder="What do you need?" autoFocus />
        <CommandList className="max-h-[400px]">
          <CommandEmpty>No results found.</CommandEmpty>
          {Object.entries(groupedItems).map(([group, items]) => (
            <CommandGroup key={group} heading={group}>
              {items.map((item) => {
                const Icon = item.icon
                return (
                  <CommandItem
                    key={item.url}
                    value={item.title}
                    onSelect={() => handleSelect(href(item.url))}
                  >
                    {Icon && <Icon />}
                    {item.title}
                  </CommandItem>
                )
              })}
            </CommandGroup>
          ))}
        </CommandList>
      </Command>
    </CommandDialog>
  )
}

export function SearchTrigger({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onClick}
      className="relative w-full justify-start font-normal text-muted-foreground sm:pr-12 md:w-36 lg:w-56"
    >
      <Search data-icon="inline-start" />
      Search...
      <Kbd className="absolute top-1/2 right-1.5 hidden -translate-y-1/2 sm:inline-flex">
        ⌘K
      </Kbd>
    </Button>
  )
}
