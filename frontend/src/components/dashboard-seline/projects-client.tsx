"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { toast } from "sonner"

import { AddProjectModal } from "@/components/launchstack/project-modal"
import { Avatar } from "@/components/seline/avatar"
import { ProgressBar } from "@/components/seline/progress-bar"
import { StatusBadge, type StatusKind } from "@/components/seline/status-badge"
import { Button } from "@/components/ui/button"
import { settlePerProject } from "@/lib/data/load-workspace"
import { projectServices } from "@/lib/services/projectService"
import type { Project, ProjectStats } from "@/types/project"
import type { ProjectMember } from "@/types/projectMember"

function badgeFor(pct: number): { kind: StatusKind; label: string } {
  if (pct >= 100) return { kind: "done", label: "Completed" }
  if (pct > 0) return { kind: "progress", label: "In progress" }
  return { kind: "pending", label: "Planning" }
}

export function ProjectsClient() {
  const { id } = useParams<{ id: string }>()
  const basePath = `/dashboard/${id}`
  const [projects, setProjects] = React.useState<Project[]>([])
  const [statsById, setStatsById] = React.useState<Map<number, ProjectStats>>(
    new Map(),
  )
  const [membersById, setMembersById] = React.useState<
    Map<number, ProjectMember[]>
  >(new Map())
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const refresh = React.useCallback(async () => {
    const list = await projectServices.getAll()
    setProjects(list)
    const ids = list.map((p) => p.project_id)
    const [stats, members] = await Promise.all([
      projectServices.getStats().catch(() => [] as ProjectStats[]),
      settlePerProject(ids, (pid) => projectServices.getMembers(pid)),
    ])
    setStatsById(new Map(stats.map((s) => [s.project_id, s])))
    setMembersById(members)
  }, [])

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        await refresh()
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load projects.",
          )
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [refresh])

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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
            Projects
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
            Every launch you own or belong to.
          </p>
        </div>
        <AddProjectModal
          onAddProject={async (data) => {
            await projectServices.create(data)
            toast.success('Project created')
            await refresh()
          }}
          trigger={
            <Button className="shadow-btn rounded-full px-4">
              Create project
            </Button>
          }
        />
      </div>

      {projects.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No projects found. Create your first project.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((p) => {
            const pct = statsById.get(p.project_id)?.work_done ?? 0
            const badge = badgeFor(pct)
            const members = membersById.get(p.project_id) ?? []
            return (
              <Link
                key={p.project_id}
                href={`${basePath}/projects/${p.project_id}`}
                className="bg-card shadow-card group block rounded-[10px] border p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display min-w-0 truncate text-xl font-normal">
                    {p.name}
                  </h2>
                  <StatusBadge kind={badge.kind} label={badge.label} />
                </div>
                <p className="text-muted-foreground mt-2 line-clamp-2 min-h-10 text-sm leading-[1.64]">
                  {p.description ?? ""}
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <ProgressBar pct={pct} className="flex-1" />
                  <span className="text-muted-foreground text-[13px]">
                    {pct}%
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-1.5">
                  {members.slice(0, 3).map((m) => (
                    <Avatar key={m.user_id} name={m.username} size={28} />
                  ))}
                  {members.length > 3 ? (
                    <span className="text-muted-foreground ml-1 text-[11px]">
                      +{members.length - 3}
                    </span>
                  ) : null}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
