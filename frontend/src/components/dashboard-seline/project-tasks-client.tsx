"use client"

import * as React from "react"

import { Avatar } from "@/components/seline/avatar"
import { StatusBadge, type StatusKind } from "@/components/seline/status-badge"
import { projectServices } from "@/lib/services/projectService"
import { taskServices } from "@/lib/services/taskService"
import type { ProjectMember } from "@/types/projectMember"
import type { Task, TaskStatus } from "@/types/task"

function taskBadgeKind(status: TaskStatus): StatusKind {
  if (status === "Done") return "done"
  if (status === "In progress" || status === "In review") return "progress"
  if (status === "To do") return "todo"
  return "backlog"
}

export function ProjectTasksClient({ projectId }: { projectId: number }) {
  const [tasks, setTasks] = React.useState<Task[]>([])
  const [members, setMembers] = React.useState<Map<number, ProjectMember>>(
    new Map(),
  )
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [taskList, memberList] = await Promise.all([
          taskServices.getByProject(projectId),
          projectServices.getMembers(projectId).catch(() => [] as ProjectMember[]),
        ])
        if (cancelled) return
        taskList.sort((a, b) => {
          const da = a.due_date ?? "9999-12-31"
          const db = b.due_date ?? "9999-12-31"
          return da.localeCompare(db) || a.title.localeCompare(b.title)
        })
        setTasks(taskList)
        setMembers(new Map(memberList.map((m) => [m.user_id, m])))
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load tasks.")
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

  if (error) {
    return (
      <p role="alert" className="text-destructive px-6 py-8 text-sm">
        {error}
      </p>
    )
  }

  return (
    <div className="space-y-6 px-6 pt-2 pb-8 lg:px-8">
      <div>
        <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
          Tasks
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
          Every task in this project — status first, owner always visible.
        </p>
      </div>

      <section className="bg-card shadow-card overflow-x-auto rounded-[10px] border">
        <div className="min-w-[800px]">
          <div className="text-muted-foreground grid grid-cols-[1fr_140px_110px_190px] gap-4 px-6 py-4 text-[11px] font-medium tracking-wide uppercase">
            <span>Task</span>
            <span>Status</span>
            <span>Priority</span>
            <span>Assignee</span>
          </div>
          <div className="flex flex-col">
            {tasks.map((t) => {
              const assignee =
                t.assignee_id !== null ? members.get(t.assignee_id) : undefined
              return (
                <div
                  key={t.task_id}
                  className="border-border grid grid-cols-[1fr_140px_110px_190px] items-center gap-4 border-t border-dashed px-6 py-4"
                >
                  <p className="line-clamp-2 min-w-0 text-sm font-medium">
                    {t.title}
                  </p>
                  <span>
                    <StatusBadge kind={taskBadgeKind(t.status)} label={t.status} />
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
                </div>
              )
            })}
            {tasks.length === 0 ? (
              <p className="text-muted-foreground px-6 py-8 text-sm">
                No tasks yet.
              </p>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  )
}
