import type { Activity } from "@/types/activity"

const VERBS: Record<Activity["action"], string> = {
  project_created: "created",
  member_added: "added a member to",
  task_created: "created",
  task_assigned: "assigned",
  task_status_changed: "moved",
  phase_changed: "changed phase of",
}

function targetLabel(activity: Activity): string {
  const type = activity.target_type
  if (type === "task") return `task LS-${activity.target_id}`
  if (type === "project") return `project LS-${activity.target_id}`
  if (type === "phase") return `phase #${activity.target_id}`
  if (type === "member") return `member #${activity.target_id}`
  return `${type} #${activity.target_id}`
}

/**
 * Structured parts for rendering: actor label + sentence tail.
 * Feed components render parts directly (no string re-parsing).
 */
export function describeActivityParts(
  activity: Activity,
  actorName: string | null,
): { actorLabel: string; text: string } {
  const actorLabel = actorName ?? `User ${activity.actor_id}`
  const verb = VERBS[activity.action] ?? "updated"
  return {
    actorLabel,
    text: `${verb} ${targetLabel(activity)}`,
  }
}

export function formatActivityTime(iso: string): string {
  const then = new Date(iso)
  const diffMs = Date.now() - then.getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return then.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  })
}
