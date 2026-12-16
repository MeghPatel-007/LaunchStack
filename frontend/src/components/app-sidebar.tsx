"use client"

import * as React from "react"
import {
  Activity,
  ArrowLeft,
  CheckSquare,
  Flag,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Settings,
  Users,
} from "lucide-react"
import Link from "next/link"
import { useParams, usePathname } from "next/navigation"
import { Logo } from "@/components/logo"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { apiClient } from "@/lib/api/apiClient"
import { projectServices } from "@/lib/services/projectService"
import { getProject } from "@/data/launchstack"

type SidebarUser = { name: string; email: string; avatar: string }

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { id } = useParams<{ id: string }>()
  const pathname = usePathname()
  const base = `/dashboard/${id}`

  const [currentUser, setCurrentUser] = React.useState<SidebarUser>({
    name: "LaunchStack user",
    email: "",
    avatar: "",
  })
  const [recentProjects, setRecentProjects] = React.useState<
    { project_id: number; name: string }[]
  >([])
  const [fetchedProject, setFetchedProject] = React.useState<{
    segment: string
    project_id: number
    name: string
  } | null>(null)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const me = await apiClient<{ userId: number }>("/auth/me")
        if (cancelled) return
        const mine = await projectServices.getAll().catch(() => [])
        if (!cancelled) setRecentProjects(mine.slice(0, 3))
        const first = mine[0]
        if (first) {
          const members = await projectServices
            .getMembers(first.project_id)
            .catch(() => [])
          const found = members.find((m) => m.user_id === me.userId)
          if (!cancelled && found) {
            setCurrentUser({
              name: found.username,
              email: found.email,
              avatar: "",
            })
            return
          }
        }
        if (!cancelled) {
          setCurrentUser({ name: `User ${me.userId}`, email: "", avatar: "" })
        }
      } catch {
        // Keep generic fallback label when /auth/me is unavailable.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const projectMatch = pathname.match(
    /\/dashboard\/[^/]+\/projects\/([^/]+)/
  )
  const sampleProject = projectMatch
    ? getProject(projectMatch[1])
    : undefined
  const projectSegment = projectMatch?.[1]

  React.useEffect(() => {
    if (!projectSegment || !/^\d+$/.test(projectSegment)) return
    let cancelled = false
    projectServices
      .getById(Number(projectSegment))
      .then((p) => {
        if (!cancelled) {
          setFetchedProject({
            segment: projectSegment,
            project_id: p.project_id,
            name: p.name,
          })
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [projectSegment])

  const apiProject =
    fetchedProject && fetchedProject.segment === projectSegment
      ? fetchedProject
      : null
  const projectRefId = apiProject
    ? String(apiProject.project_id)
    : sampleProject?.id
  const project = apiProject ?? sampleProject
  const projectName = apiProject?.name ?? sampleProject?.name

  const workspaceItems = [
    {
      title: "Overview",
      url: base,
      icon: LayoutDashboard,
      isActive: pathname === base,
    },
    {
      title: "My Work",
      url: `${base}/tasks`,
      icon: CheckSquare,
      isActive: pathname.startsWith(`${base}/tasks`),
    },
    {
      title: "Projects",
      url: `${base}/projects`,
      icon: FolderKanban,
      isActive: pathname.startsWith(`${base}/projects`),
    },
    {
      title: "Members",
      url: `${base}/members`,
      icon: Users,
      isActive: pathname.startsWith(`${base}/members`),
    },
    {
      title: "Activity",
      url: `${base}/activity`,
      icon: Activity,
      isActive: pathname.startsWith(`${base}/activity`),
    },
  ]

  const projectItems = project
    ? [
        {
          title: "Overview",
          url: `${base}/projects/${projectRefId}`,
          icon: LayoutDashboard,
          isActive: pathname === `${base}/projects/${projectRefId}`,
        },
        {
          title: "Phases",
          url: `${base}/projects/${projectRefId}/phases`,
          icon: Flag,
          isActive: pathname.startsWith(`${base}/projects/${projectRefId}/phases`),
        },
        {
          title: "Members",
          url: `${base}/projects/${projectRefId}/members`,
          icon: Users,
          isActive: pathname.startsWith(
            `${base}/projects/${projectRefId}/members`
          ),
        },
        {
          title: "Activity",
          url: `${base}/projects/${projectRefId}/activity`,
          icon: Activity,
          isActive: pathname.startsWith(
            `${base}/projects/${projectRefId}/activity`
          ),
        },
        {
          title: "Project settings",
          url: `${base}/projects/${projectRefId}/settings`,
          icon: Settings,
          isActive: pathname.startsWith(
            `${base}/projects/${projectRefId}/settings`
          ),
        },
      ]
    : []

  return (
    <Sidebar {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            {project ? (
              <SidebarMenuButton
                size="lg"
                tooltip={projectName}
                render={
                  <Link href={`${base}/projects/${projectRefId}`} />
                }
              >
                <div
                  className={cn(
                    "flex aspect-square size-8 items-center justify-center rounded-lg text-xs font-semibold text-white",
                    apiProject ? "bg-primary text-primary-foreground" : sampleProject?.accent
                  )}
                >
                  {apiProject
                    ? projectName
                        ?.split(/\s+/)
                        .map((w) => w[0])
                        .slice(0, 2)
                        .join("")
                    : sampleProject?.key}
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{projectName}</span>
                  <span className="text-muted-foreground truncate text-xs">
                    {apiProject
                      ? `LS-${apiProject.project_id}`
                      : `${sampleProject?.status} · ${sampleProject?.key}`}
                  </span>
                </div>
              </SidebarMenuButton>
            ) : (
              <SidebarMenuButton
                size="lg"
                tooltip="LaunchStack"
                render={<Link href={base} />}
              >
                <div className="bg-primary text-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <Logo size={24} className="text-current" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">LaunchStack</span>
                  <span className="text-muted-foreground truncate text-xs">
                    Acme workspace
                  </span>
                </div>
              </SidebarMenuButton>
            )}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {project ? (
          <>
            <NavMain label="Project" items={projectItems} />
            <NavMain
              label=""
              items={[
                {
                  title: "Back to workspace",
                  url: base,
                  icon: ArrowLeft,
                },
              ]}
            />
          </>
        ) : (
          <>
            <NavMain label="Workspace" items={workspaceItems} />
            {recentProjects.length > 0 ? (
              <SidebarGroup>
                <SidebarGroupLabel>Recent projects</SidebarGroupLabel>
                <SidebarMenu>
                  {recentProjects.map((item) => (
                    <SidebarMenuItem key={item.project_id}>
                      <SidebarMenuButton
                        tooltip={item.name}
                        isActive={
                          pathname ===
                            `${base}/projects/${item.project_id}` ||
                          pathname.startsWith(
                            `${base}/projects/${item.project_id}/`,
                          )
                        }
                        render={
                          <Link
                            href={`${base}/projects/${item.project_id}`}
                          />
                        }
                      >
                        <span className="truncate">{item.name}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            ) : null}
            <NavMain
              label=""
              items={[
                {
                  title: "Settings",
                  url: `${base}/settings/account`,
                  icon: Settings,
                  isActive: pathname.startsWith(`${base}/settings`),
                },
                {
                  title: "Help",
                  url: "",
                  icon: HelpCircle,
                  disabled: true,
                },
              ]}
            />
          </>
        )}
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={currentUser} base={base} />
      </SidebarFooter>
    </Sidebar>
  )
}
