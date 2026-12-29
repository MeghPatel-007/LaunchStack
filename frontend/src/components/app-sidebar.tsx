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
import { useSidebarData } from "@/components/use-sidebar-data"

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { id } = useParams<{ id: string }>()
  const pathname = usePathname()
  const base = `/dashboard/${id}`

  const projectMatch = pathname.match(
    /\/dashboard\/[^/]+\/projects\/([^/]+)/
  )
  const projectSegment = projectMatch?.[1]

  const { currentUser, recentProjects, apiProject } =
    useSidebarData(projectSegment)

  const projectRefId = apiProject ? String(apiProject.project_id) : undefined
  const project = apiProject
  const projectName = apiProject?.name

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
          title: "Tasks",
          url: `${base}/projects/${projectRefId}/tasks`,
          icon: CheckSquare,
          isActive: pathname.startsWith(
            `${base}/projects/${projectRefId}/tasks`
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
                <div className="bg-primary text-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg text-xs font-semibold">
                  {projectName
                    ?.split(/\s+/)
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")}
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">{projectName}</span>
                  <span className="text-muted-foreground truncate text-xs">
                    LS-{apiProject?.project_id}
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
                    Workspace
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
                  url: `${base}/help`,
                  icon: HelpCircle,
                  isActive: pathname.startsWith(`${base}/help`),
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
