"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import { ProgressBar } from "@/components/seline/progress-bar"
import { StatusBadge } from "@/components/seline/status-badge"
import { describeActivityParts, formatActivityTime } from "@/lib/data/activity-label"
import {
  buildMemberIndex,
  computeTaskStats,
  settlePerProject,
} from "@/lib/data/load-workspace"
import { activityServices } from "@/lib/services/activityService"
import { projectServices } from "@/lib/services/projectService"
import { taskServices } from "@/lib/services/taskService"
import { formatDateOnly } from "@/lib/format-date"
import { taskStatusToKind } from "@/lib/badge-utils"
import type { Activity } from "@/types/activity"
import type { Project, ProjectStats } from "@/types/project"
import type { Task } from "@/types/task"

export function DashboardHomeClient() {
  const { id } = useParams<{ id: string }>()
  const base = `/dashboard/${id}`
  const parsedUserId = Number(id)
  const userId = Number.isInteger(parsedUserId) ? parsedUserId : 0
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [projects, setProjects] = React.useState<Project[]>([])
  const [statsById, setStatsById] = React.useState<Map<number, ProjectStats>>(
    new Map(),
  )
  const [allTasks, setAllTasks] = React.useState<Task[]>([])
  const [activities, setActivities] = React.useState<Activity[]>([])
  const [memberNames, setMemberNames] = React.useState<Map<number, string>>(
    new Map(),
  )

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const projectList = await projectServices.getAll()
        if (cancelled) return
        setProjects(projectList)
        const ids = projectList.map((p) => p.project_id)

        const [stats, tasksByProject, membersByProject, actsByProject] =
          await Promise.all([
            projectServices.getStats().catch(() => [] as ProjectStats[]),
            settlePerProject(ids, (pid) => taskServices.getByProject(pid)),
            settlePerProject(ids, (pid) => projectServices.getMembers(pid)),
            settlePerProject(ids, async (pid) => {
              const page = await activityServices.getByProject(pid, 1, 10)
              return page.activities
            }),
          ])
        if (cancelled) return

        setStatsById(new Map(stats.map((s) => [s.project_id, s])))
        setAllTasks(ids.flatMap((pid) => tasksByProject.get(pid) ?? []))

        const index = buildMemberIndex(membersByProject)
        setMemberNames(
          new Map(
            [...index.entries()].map(([uid, m]) => [uid, m.username]),
          ),
        )

        const merged = ids
          .flatMap((pid) => actsByProject.get(pid) ?? [])
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
        setActivities(merged.slice(0, 5))
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load workspace.",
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

  const summary = React.useMemo(() => computeTaskStats(allTasks), [allTasks])

  const assigned = React.useMemo(() => {
    const mine = allTasks.filter(
      (t) => t.assignee_id === userId && t.status !== "Done",
    )
    const seen = new Set<number>()
    const rows: Task[] = []
    for (const t of [...summary.overdue, ...mine]) {
      if (!seen.has(t.task_id)) {
        seen.add(t.task_id)
        rows.push(t)
      }
      if (rows.length >= 4) break
    }
    return rows
  }, [allTasks, summary.overdue, userId])

  const projectName = React.useCallback(
    (id: number) =>
      projects.find((p) => p.project_id === id)?.name ?? `Project ${id}`,
    [projects],
  )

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

  const stats = [
    { label: "Total tasks", value: summary.total, hint: `across ${projects.length} projects`, labelClass: "text-muted-foreground" },
    { label: "Completed", value: summary.completed, hint: `${summary.total ? Math.round((summary.completed / summary.total) * 100) : 0}% of all work`, labelClass: "text-cyan-signal" },
    { label: "Active", value: summary.inProgress, hint: "active right now", labelClass: "text-cyan-edge" },
    { label: "Overdue", value: summary.overdue.length, hint: "needs attention today", labelClass: "text-neutral-gray" },
  ]

  return (
    <div className="space-y-10 px-6 pt-4 pb-12 lg:px-8">
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
            Dashboard
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
            Workspace overview: projects, assigned work and recent activity.
          </p>
        </div>
        <Button
          nativeButton={false}
          className="shadow-btn rounded-full px-4"
          render={<Link href={`${base}/projects`} />}
        >
          Create project
        </Button>

      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-card shadow-card rounded-[10px] border p-6"
          >
            <p className={`text-[11px] font-medium tracking-wide uppercase ${s.labelClass}`}>
              {s.label}
            </p>
            <p className="font-display mt-1.5 text-2xl">
              {s.value.toLocaleString()}
            </p>
            <p className="text-muted-foreground mt-1 text-[13px]">{s.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="bg-card shadow-card rounded-[10px] border p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium">Recent projects</h2>
            <Link
              href={`${base}/projects`}
              className="text-cyan-edge text-[11px] font-medium tracking-wide uppercase hover:underline"
            >
              View all
            </Link>
          </div>
          <div className="mt-4 flex flex-col gap-5">
            {projects.slice(0, 4).map((p) => {
              const pct = statsById.get(p.project_id)?.work_done ?? 0
              return (
                <div key={p.project_id}>
                  <Link
                    href={`${base}/projects/${p.project_id}`}
                    className="block truncate text-sm font-medium hover:underline"
                  >
                    {p.name}
                  </Link>
                  <p className="text-muted-foreground mt-0.5 text-[11px] tracking-wide uppercase">
                    LS-{p.project_id} · {p.project_type}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <ProgressBar pct={pct} className="flex-1" />
                    <span className="text-muted-foreground text-[13px]">
                      {pct}%
                    </span>
                  </div>
                </div>
              )
            })}
            {projects.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                No projects yet. Create your first project.
              </p>
            ) : null}
          </div>
        </section>

        <section className="bg-card shadow-card rounded-[10px] border p-6">
          <h2 className="text-base font-medium">Assigned tasks</h2>
          <div className="mt-2 flex flex-col">
            {assigned.map((t) => (
              <div
                key={t.task_id}
                className="border-border flex items-center justify-between gap-3 border-b border-dashed py-3 last:border-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    {projectName(t.project_id)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <StatusBadge kind={taskStatusToKind(t.status)} label={t.status} />
                  {t.due_date ? (
                    <span className="text-muted-foreground text-xs">
                      {formatDateOnly(t.due_date)}
                    </span>
                  ) : null}
                </div>
              </div>
            ))}
            {assigned.length === 0 ? (
              <p className="text-muted-foreground py-3 text-sm">
                Nothing assigned to you right now.
              </p>
            ) : null}
          </div>
        </section>
      </div>

      <section className="bg-card shadow-card rounded-[10px] border p-6">
        <h2 className="text-base font-medium">Activity feed</h2>
        <div className="mt-2 flex flex-col">
          {activities.map((a) => {
            const parts = describeActivityParts(
              a,
              memberNames.get(a.actor_id) ?? null,
            )
            return (
              <div
                key={a.activity_id}
                className="border-border flex items-center justify-between gap-4 border-b border-dashed py-3 last:border-0"
              >
                <p className="min-w-0 truncate text-sm">
                  <span className="font-medium">{parts.actorLabel}</span>{" "}
                  {parts.text}
                </p>
                <span className="text-muted-foreground shrink-0 text-xs">
                  {formatActivityTime(a.created_at)}
                </span>
              </div>
            )
          })}
          {activities.length === 0 ? (
            <p className="text-muted-foreground py-3 text-sm">
              No activity yet.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  )
}
