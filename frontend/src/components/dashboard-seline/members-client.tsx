"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"

import { Avatar } from "@/components/seline/avatar"
import { StatusBadge } from "@/components/seline/status-badge"
import { settlePerProject } from "@/lib/data/load-workspace"
import { memberRoleToKind } from "@/lib/badge-utils"
import { projectServices } from "@/lib/services/projectService"
import type { Project } from "@/types/project"
import type { ProjectMember } from "@/types/projectMember"

type ProjectGroup = {
  project: Project
  members: ProjectMember[]
}

function sortMembers(members: ProjectMember[]): ProjectMember[] {
  return [...members].sort((a, b) => {
    if (a.role !== b.role) return a.role === "OWNER" ? -1 : 1
    return a.username.localeCompare(b.username)
  })
}

export function MembersClient() {
  const { id } = useParams<{ id: string }>()
  const basePath = `/dashboard/${id}`
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [groups, setGroups] = React.useState<ProjectGroup[]>([])

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const projects = await projectServices.getAll()
        const byProject = await settlePerProject(
          projects.map((p) => p.project_id),
          (pid) => projectServices.getMembers(pid),
        )
        if (cancelled) return
        const next: ProjectGroup[] = [...projects]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((project) => ({
            project,
            members: sortMembers(byProject.get(project.project_id) ?? []),
          }))
        setGroups(next)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load members.",
          )
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  if (isLoading) {
    return <p className="text-muted-foreground px-6 py-8 text-sm">Loading…</p>
  }

  if (error) {
    return (
      <p role="alert" className="text-destructive px-6 py-8 text-sm">
        {error}
      </p>
    )
  }

  return (
    <div className="space-y-10 px-6 pt-4 pb-12 lg:px-8">
      <div>
        <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
          Members
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
          Everyone in this workspace, grouped by project. Badges show each
          person&apos;s role in that project.
        </p>
      </div>

      {groups.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No projects yet. Members appear here once a project exists.
        </p>
      ) : (
        groups.map(({ project, members }) => {
          const yourRole = memberRoleToKind(project.role)
          return (
            <section
              key={project.project_id}
              className="bg-card shadow-card rounded-[10px] border"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed px-5 py-4">
                <div className="min-w-0">
                  <Link
                    href={`${basePath}/projects/${project.project_id}`}
                    className="truncate text-sm font-medium hover:underline"
                  >
                    {project.name}
                  </Link>
                  <p className="text-muted-foreground text-[11px] tracking-wide uppercase">
                    LS-{project.project_id} · {members.length}{" "}
                    {members.length === 1 ? "member" : "members"}
                  </p>
                </div>
                <StatusBadge
                  kind={yourRole.kind}
                  label={`You are ${yourRole.label}`}
                />
              </div>
              <div className="flex flex-col">
                {members.map((m) => (
                  <div
                    key={m.user_id}
                    className="border-border flex items-center gap-3 border-b border-dashed px-5 py-3.5 last:border-0"
                  >
                    <Avatar name={m.username} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {m.username}
                      </p>
                      <p className="text-muted-foreground truncate text-[13px]">
                        {m.email}
                      </p>
                    </div>
                    <StatusBadge {...memberRoleToKind(m.role)} />
                  </div>
                ))}
                {members.length === 0 ? (
                  <p className="text-muted-foreground px-5 py-8 text-sm">
                    No members yet.
                  </p>
                ) : null}
              </div>
            </section>
          )
        })
      )}
    </div>
  )
}
