"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"

import { Avatar } from "@/components/seline/avatar"
import { ProgressBar } from "@/components/seline/progress-bar"
import { StatusBadge, type StatusKind } from "@/components/seline/status-badge"
import { Button } from "@/components/ui/button"
import { projectServices } from "@/lib/services/projectService"
import { phaseServices } from "@/lib/services/projectPhaseService"
import { taskServices } from "@/lib/services/taskService"
import { formatDateTime, formatDateOnly } from "@/lib/format-date"
import { phaseProgress, phaseStatusToKind, taskStatusToKind } from "@/lib/badge-utils"
import type { Phase } from "@/types/phase"
import type { Project } from "@/types/project"
import type { ProjectMember } from "@/types/projectMember"
import type { Task } from "@/types/task"

const TABS = [
  { label: "Overview", href: "", active: true },
  { label: "Tasks", href: "/tasks", active: false },
  { label: "Members", href: "/members", active: false },
  { label: "Activity", href: "/activity", active: false },
] as const

export function ProjectDetailClient({ projectId }: { projectId: number }) {
  const { id } = useParams<{ id: string }>()
  const base = `/dashboard/${id}`
  const [project, setProject] = React.useState<Project | null>(null)
  const [phases, setPhases] = React.useState<Phase[]>([])
  const [members, setMembers] = React.useState<ProjectMember[]>([])
  const [tasks, setTasks] = React.useState<Task[]>([])
  const [allTasks, setAllTasks] = React.useState<Task[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [p, ph, mem, tsk] = await Promise.all([
          projectServices.getById(projectId),
          phaseServices.getAll(projectId).catch(() => [] as Phase[]),
          projectServices.getMembers(projectId).catch(() => [] as ProjectMember[]),
          taskServices.getByProject(projectId).catch(() => [] as Task[]),
        ])
        if (cancelled) return
        setProject(p)
        setPhases(ph)
        setMembers(mem)
        setAllTasks(tsk)
        setTasks(tsk.slice(0, 4))
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load project.",
          )
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [projectId])

  if (isLoading) {
    return <p className="text-muted-foreground px-6 py-8 text-sm">Loading…</p>
  }

  if (error || !project) {
    return (
      <p role="alert" className="text-destructive px-6 py-8 text-sm">
        {error ?? "Project not found."}
      </p>
    )
  }

  const completed = phases.filter((p) => p.status === "COMPLETED").length
  const overall = phases.length
    ? Math.round((completed / phases.length) * 100)
    : 0
  const headerBadge =
    overall >= 100 && phases.length > 0
      ? { kind: "done" as StatusKind, label: "Completed" }
      : overall > 0
        ? { kind: "progress" as StatusKind, label: "In progress" }
        : { kind: "pending" as StatusKind, label: "Planning" }

  return (
    <div className="space-y-10 px-6 pt-4 pb-12 lg:px-8">
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display truncate text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
              {project.name}
            </h1>
            <StatusBadge kind={headerBadge.kind} label={headerBadge.label} />
          </div>
          <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
            {project.description ?? "No description"} · LS-{project.project_id}{" "}
            · {project.project_type}
          </p>
        </div>
        <Button
          nativeButton={false}
          className="shadow-btn rounded-full px-4"
          render={<Link href={`${base}/tasks`} />}
        >
          New task
        </Button>

      </div>

      <nav
        aria-label="Project"
        className="border-border flex gap-8 border-b border-dashed"
      >
        {TABS.map((tab) => (
          <Link
            key={tab.label}
            href={`${base}/projects/${projectId}${tab.href}`}
            aria-current={tab.active ? "page" : undefined}
            className={
              tab.active
                ? "text-cyan-edge -mb-px border-b border-dashed border-current pb-2.5 text-[13px] font-medium tracking-wide uppercase"
                : "text-muted-foreground pb-2.5 text-[13px] font-medium tracking-wide uppercase hover:text-foreground"
            }
          >
            {tab.label}
          </Link>
        ))}
      </nav>

      <div className="grid gap-4 lg:grid-cols-[1fr_400px]">
        <section className="bg-card shadow-card rounded-[10px] border p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[20px] leading-[1.2] font-normal tracking-[-0.1px]">Progress overview</h2>
            <span className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
              Overall: {overall}%
            </span>
          </div>
          <div className="mt-2 flex flex-col">
            {phases.map((phase) => {
              const b = phaseStatusToKind(phase.status)
              const pct = phaseProgress(phase.status)
              const phaseTasks = allTasks.filter((t) => t.phase_id === phase.phase_id)
              const done = phaseTasks.filter((t) => t.status === "Done").length
              const timing = [
                phase.deadline ? `Deadline ${formatDateOnly(phase.deadline)}` : null,
                phase.updated_at ? `Updated ${formatDateTime(phase.updated_at)}` : null,
              ]
                .filter(Boolean)
                .join(" · ")
              return (
                <div
                  key={phase.phase_id}
                  className="border-border border-b border-dashed py-4 last:border-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-medium">{phase.name}</p>
                    <StatusBadge kind={b.kind} label={b.label} />
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <p className="text-[11px] font-medium tracking-wide uppercase text-muted-foreground">
                      Phase progress
                    </p>
                    <p className="text-xs font-medium">
                      {done} of {phaseTasks.length} tasks done · {pct}%
                    </p>
                  </div>
                  <ProgressBar pct={pct} className="mt-2" />
                  {timing ? (
                    <p className="text-muted-foreground mt-2 text-xs uppercase">
                      {timing}
                    </p>
                  ) : null}
                </div>
              )
            })}
            {phases.length === 0 ? (
              <p className="text-muted-foreground py-4 text-sm">
                No phases yet.
              </p>
            ) : null}
          </div>
        </section>

        <section className="bg-card shadow-card rounded-[10px] border p-6">
          <h2 className="font-display text-[20px] leading-[1.2] font-normal tracking-[-0.1px]">Team</h2>
          <div className="mt-3 flex flex-col">
            {members.map((m) => (
              <div key={m.user_id} className="flex items-center gap-3 py-2.5">
                <Avatar name={m.username} size={32} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{m.username}</p>
                  <p className="text-muted-foreground text-[11px] tracking-wide uppercase">
                    {m.role}
                  </p>
                </div>
              </div>
            ))}
            {members.length === 0 ? (
              <p className="text-muted-foreground py-3 text-sm">
                No members yet.
              </p>
            ) : null}
          </div>
        </section>
      </div>

      <section className="bg-card shadow-card rounded-[10px] border p-6">
        <h2 className="font-display text-[20px] leading-[1.2] font-normal tracking-[-0.1px]">Task list</h2>
        <div className="mt-2 flex flex-col">
          {tasks.map((t) => (
            <div
              key={t.task_id}
              className="border-border flex items-center justify-between gap-3 border-b border-dashed py-3 last:border-0"
            >
              <p className="min-w-0 flex-1 truncate text-sm font-medium">
                {t.title}
              </p>
              <StatusBadge kind={taskStatusToKind(t.status)} label={t.status} />
              {t.due_date ? (
                <span className="text-muted-foreground w-20 shrink-0 text-right text-xs">
                  {formatDateOnly(t.due_date)}
                </span>
              ) : null}
            </div>
          ))}
          {tasks.length === 0 ? (
            <p className="text-muted-foreground py-3 text-sm">
              No tasks yet.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  )
}
