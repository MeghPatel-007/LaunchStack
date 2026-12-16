"use client"

import * as React from "react"

import { Avatar } from "@/components/seline/avatar"
import { StatusBadge, type StatusKind } from "@/components/seline/status-badge"
import { Button } from "@/components/ui/button"
import {
  buildMemberIndex,
  computeTaskStats,
  settlePerProject,
} from "@/lib/data/load-workspace"
import { projectServices } from "@/lib/services/projectService"
import { taskServices } from "@/lib/services/taskService"
import type { Task, TaskStatus } from "@/types/task"
import type { ProjectMember } from "@/types/projectMember"

const PAGE_SIZE = 10

function taskBadgeKind(status: TaskStatus): StatusKind {
  if (status === "Done") return "done"
  if (status === "In progress" || status === "In review") return "progress"
  if (status === "To do") return "todo"
  return "backlog"
}

export function TasksClient() {
  const [tasks, setTasks] = React.useState<Task[]>([])
  const [members, setMembers] = React.useState<Map<number, ProjectMember>>(
    new Map(),
  )
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [page, setPage] = React.useState(1)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const projects = await projectServices.getAll()
        const ids = projects.map((p) => p.project_id)
        const [tasksByProject, membersByProject] = await Promise.all([
          settlePerProject(ids, (pid) => taskServices.getByProject(pid)),
          settlePerProject(ids, (pid) => projectServices.getMembers(pid)),
        ])
        if (cancelled) return
        const flat = ids.flatMap((pid) => tasksByProject.get(pid) ?? [])
        flat.sort((a, b) => {
          const da = a.due_date ?? "9999-12-31"
          const db = b.due_date ?? "9999-12-31"
          return da.localeCompare(db) || a.title.localeCompare(b.title)
        })
        setTasks(flat)
        setMembers(buildMemberIndex(membersByProject))
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load tasks.",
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

  const summary = React.useMemo(() => computeTaskStats(tasks), [tasks])
  const totalPages = Math.max(1, Math.ceil(tasks.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = tasks.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const chips: { label: string; kind: StatusKind }[] = [
    { label: `All · ${summary.total}`, kind: "backlog" },
    {
      label: `Todo · ${summary.byStatus.Backlog + summary.byStatus["To do"]}`,
      kind: "todo",
    },
    { label: `In progress · ${summary.inProgress}`, kind: "progress" },
    { label: `Completed · ${summary.completed}`, kind: "done" },
  ]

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
    <div className="space-y-6 px-6 pt-2 pb-8 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
            Tasks
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
            Every task across your projects — status first, owner always
            visible.
          </p>
        </div>
        <Button
          disabled
          className="shadow-btn rounded-full px-4"
          title="Task creation is handled separately"
        >
          New task
        </Button>
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Task counts by status">
        {chips.map((c) => (
          <StatusBadge key={c.label} kind={c.kind} label={c.label} />
        ))}
      </div>

      <section className="bg-card shadow-card overflow-x-auto rounded-[10px] border">
        <div className="min-w-[900px]">
          <div className="text-muted-foreground grid grid-cols-[1fr_90px_140px_110px_190px_90px] gap-4 px-6 py-4 text-[11px] font-medium tracking-wide uppercase">
            <span>Task</span>
            <span>ID</span>
            <span>Status</span>
            <span>Priority</span>
            <span>Assignee</span>
            <span>Due</span>
          </div>
          <div className="flex flex-col">
            {pageRows.map((t) => {
              const assignee =
                t.assignee_id !== null ? members.get(t.assignee_id) : undefined
              return (
                <div
                  key={t.task_id}
                  className="border-border grid grid-cols-[1fr_90px_140px_110px_190px_90px] items-center gap-4 border-t border-dashed px-6 py-4"
                >
                  <p className="line-clamp-2 min-w-0 text-sm font-medium">
                    {t.title}
                  </p>
                  <span className="text-muted-foreground font-mono text-[11px]">
                    LS-{t.task_id}
                  </span>
                  <span>
                    <StatusBadge
                      kind={taskBadgeKind(t.status)}
                      label={t.status}
                    />
                  </span>
                  <span
                    className={
                      t.priority === "Critical"
                        ? "text-destructive text-[13px] font-medium"
                        : t.priority === "High"
                          ? "text-[13px] font-medium"
                          : "text-muted-foreground text-[13px]"
                    }
                  >
                    {t.priority}
                  </span>
                  <span className="flex min-w-0 items-center gap-2">
                    {assignee ? (
                      <>
                        <Avatar name={assignee.username} size={28} />
                        <span className="truncate text-[13px]">
                          {assignee.username}
                        </span>
                      </>
                    ) : (
                      <span className="text-muted-foreground text-[13px]">
                        Unassigned
                      </span>
                    )}
                  </span>
                  <span className="text-muted-foreground font-mono text-[11px]">
                    {t.due_date ?? "—"}
                  </span>
                </div>
              )
            })}
            {pageRows.length === 0 ? (
              <p className="text-muted-foreground px-6 py-8 text-sm">
                No tasks yet.
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
          {tasks.length.toLocaleString()} tasks · Page {safePage} of{" "}
          {totalPages}
        </span>
        <div className="ml-auto flex gap-3">
          <Button
            variant="outline"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-full px-4"
          >
            Previous
          </Button>
          <Button
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="shadow-btn rounded-full px-4"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
