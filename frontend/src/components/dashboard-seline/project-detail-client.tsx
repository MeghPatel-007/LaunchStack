"use client"

import * as React from "react"
import Link from "next/link"

import { Avatar } from "@/components/seline/avatar"
import { ProgressBar } from "@/components/seline/progress-bar"
import { StatusBadge, type StatusKind } from "@/components/seline/status-badge"
import { Button } from "@/components/ui/button"
import { projectServices } from "@/lib/services/projectService"
import { phaseServices } from "@/lib/services/projectPhaseService"
import { taskServices } from "@/lib/services/taskService"
import type { Phase, PhaseStatus } from "@/types/phase"
import type { Project } from "@/types/project"
import type { ProjectMember } from "@/types/projectMember"
import type { Task, TaskStatus } from "@/types/task"

function phaseBadge(status: PhaseStatus): { kind: StatusKind; label: string } {
  if (status === "COMPLETED") return { kind: "done", label: "Completed" }
  if (status === "IN_PROGRESS") return { kind: "progress", label: "In progress" }
  return { kind: "pending", label: "Planned" }
}

function phasePct(status: PhaseStatus): number {
  if (status === "COMPLETED") return 100
  if (status === "IN_PROGRESS") return 60
  return 0
}

function taskBadgeKind(status: TaskStatus): StatusKind {
  if (status === "Done") return "done"
  if (status === "In progress" || status === "In review") return "progress"
  if (status === "To do") return "todo"
  return "backlog"
}

function formatRange(start: string | null, finish: string | null): string {
  const fmt = (iso: string) =>
    new Date(iso)
      .toLocaleDateString("en-US", { month: "short", day: "2-digit" })
      .toUpperCase()
  if (start && finish) return `${fmt(start)} — ${fmt(finish)}`
  if (start) return `Started ${fmt(start)}`
  return "Not started"
}

const TABS = [
  { label: "Overview", href: "", active: true },
  { label: "Tasks", href: "/board", active: false },
  { label: "Members", href: "/members", active: false },
  { label: "Activity", href: "/activity", active: false },
] as const

export function ProjectDetailClient({
  base,
  projectId,
}: {
  base: string
  projectId: number
}) {
  const [project, setProject] = React.useState<Project | null>(null)
  const [phases, setPhases] = React.useState<Phase[]>([])
  const [members, setMembers] = React.useState<ProjectMember[]>([])
  const [tasks, setTasks] = React.useState<Task[]>([])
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
    <div className="space-y-6 px-6 pt-2 pb-8 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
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
        <section className="bg-card shadow-card rounded-[10px] border p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium">Progress overview</h2>
            <span className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
              Overall — {overall}%
            </span>
          </div>
          <div className="mt-2 flex flex-col">
            {phases.map((phase) => {
              const b = phaseBadge(phase.status)
              const pct = phasePct(phase.status)
              return (
                <div
                  key={phase.phase_id}
                  className="border-border border-b border-dashed py-4 last:border-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-sm font-medium">{phase.name}</p>
                    <StatusBadge kind={b.kind} label={b.label} />
                  </div>
                  <ProgressBar pct={pct} className="mt-3" />
                  <p className="text-muted-foreground mt-2 text-xs uppercase">
                    {formatRange(phase.start_time, phase.finished_time)}
                  </p>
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

        <section className="bg-card shadow-card rounded-[10px] border p-5">
          <h2 className="text-base font-medium">Team</h2>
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

      <section className="bg-card shadow-card rounded-[10px] border p-5">
        <h2 className="text-base font-medium">Task list</h2>
        <div className="mt-2 flex flex-col">
          {tasks.map((t) => (
            <div
              key={t.task_id}
              className="border-border flex items-center justify-between gap-3 border-b border-dashed py-3 last:border-0"
            >
              <p className="min-w-0 flex-1 truncate text-sm font-medium">
                {t.title}
              </p>
              <StatusBadge kind={taskBadgeKind(t.status)} label={t.status} />
              <span className="text-muted-foreground w-20 shrink-0 text-right text-xs">
                {t.due_date ?? "—"}
              </span>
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
