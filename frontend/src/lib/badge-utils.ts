import type { StatusKind } from "@/components/seline/status-badge"
import type { TaskStatus } from "@/types/task"
import type { PhaseStatus } from "@/types/phase"

/** Centralized status→badge-kind mapping used by all client components. */
export function taskStatusToKind(status: TaskStatus): StatusKind {
  if (status === "Done") return "done"
  if (status === "In progress" || status === "In review") return "progress"
  if (status === "To do") return "todo"
  return "backlog"
}

export function phaseStatusToKind(status: PhaseStatus): { kind: StatusKind; label: string } {
  if (status === "COMPLETED") return { kind: "done", label: "Completed" }
  if (status === "IN_PROGRESS") return { kind: "progress", label: "In progress" }
  return { kind: "pending", label: "Planned" }
}

export function phaseProgress(phase: { status: PhaseStatus; start_time: string | null; finished_time: string | null }): number {
  if (phase.status === "COMPLETED") return 100
  if (phase.status === "IN_PROGRESS") {
    if (phase.start_time && phase.finished_time) {
      const start = new Date(phase.start_time).getTime()
      const end = new Date(phase.finished_time).getTime()
      const now = Date.now()
      if (now >= end) return 100
      if (now <= start) return 0
      return Math.round(((now - start) / (end - start)) * 100)
    }
    return 50 // fallback when dates missing
  }
  return 0
}

export function memberRoleToKind(role: string): { kind: StatusKind; label: string } {
  if (role === "OWNER") return { kind: "done", label: "Owner" }
  return { kind: "backlog", label: "Member" }
}