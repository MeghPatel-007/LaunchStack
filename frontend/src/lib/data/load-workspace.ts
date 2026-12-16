import type { ProjectMember } from "@/types/projectMember"
import type { Task, TaskStatus } from "@/types/task"

/**
 * Run one async loader per project id; failures settle to an empty list for
 * that project instead of rejecting the whole workspace load.
 */
export async function settlePerProject<T>(
  projectIds: number[],
  load: (projectId: number) => Promise<T[]>,
): Promise<Map<number, T[]>> {
  const results = await Promise.allSettled(projectIds.map((id) => load(id)))
  const out = new Map<number, T[]>()
  projectIds.forEach((id, i) => {
    const r = results[i]
    out.set(id, r.status === "fulfilled" ? r.value : [])
  })
  return out
}

export function buildMemberIndex(
  membersByProject: Map<number, ProjectMember[]>,
): Map<number, ProjectMember> {
  const index = new Map<number, ProjectMember>()
  for (const members of membersByProject.values()) {
    for (const m of members) {
      if (!index.has(m.user_id)) index.set(m.user_id, m)
    }
  }
  return index
}

/** Local calendar date (YYYY-MM-DD) — due_date values are local dates. */
export function localTodayKey(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export type TaskSummary = {
  total: number
  completed: number
  inProgress: number
  pending: number
  byStatus: Record<TaskStatus, number>
  overdue: Task[]
}

export function computeTaskStats(
  tasks: Task[],
  todayKey: string = localTodayKey(),
): TaskSummary {
  const byStatus: Record<TaskStatus, number> = {
    Backlog: 0,
    "To do": 0,
    "In progress": 0,
    "In review": 0,
    Done: 0,
  }
  for (const t of tasks) byStatus[t.status]++

  const overdue = tasks
    .filter(
      (t) =>
        t.status !== "Done" && t.due_date !== null && t.due_date < todayKey,
    )
    .sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""))

  return {
    total: tasks.length,
    completed: byStatus.Done,
    inProgress: byStatus["In progress"] + byStatus["In review"],
    pending: byStatus.Backlog + byStatus["To do"],
    byStatus,
    overdue,
  }
}
