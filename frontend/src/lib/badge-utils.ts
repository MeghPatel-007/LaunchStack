import type { StatusKind } from "@/components/seline/status-badge"
import type { TaskStatus } from "@/types/task"
import type { PhaseStatus } from "@/types/phase"

/** Centralized status→badge-kind mapping used by all client components. */
export function taskStatusToKind(status: TaskStatus): StatusKind {
  if (status === "Done") return "done"
  if (status === "Under Review") return "progress"
  if (status === "Under Work") return "todo"
  return "backlog"
}

export function phaseStatusToKind(status: PhaseStatus): { kind: StatusKind; label: string } {
  if (status === "COMPLETED") return { kind: "done", label: "Completed" }
  if (status === "IN_PROGRESS") return { kind: "progress", label: "In progress" }
  return { kind: "pending", label: "Planned" }
}

export function phaseProgress(status: PhaseStatus): number {
  if (status === "COMPLETED") return 100
  if (status === "IN_PROGRESS") return 50
  return 0
}

export function memberRoleToKind(role: string): { kind: StatusKind; label: string } {
  if (role === "OWNER") return { kind: "done", label: "Owner" }
  return { kind: "backlog", label: "Member" }
}