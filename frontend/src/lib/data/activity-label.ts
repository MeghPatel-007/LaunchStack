import { formatDateTime } from "@/lib/format-date"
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

/** Display timestamp: date + hours:minutes, no seconds. */
export function formatActivityTime(iso: string): string {
  return formatDateTime(iso)
}
