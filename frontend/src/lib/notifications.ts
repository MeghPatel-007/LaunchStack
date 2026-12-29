import {
  buildMemberIndex,
  settlePerProject,
} from "@/lib/data/load-workspace"
import { activityServices } from "@/lib/services/activityService"
import { projectServices } from "@/lib/services/projectService"
import type { Activity } from "@/types/activity"

export const NOTIFICATION_PREF_KEY = "ls-notifications-pref"
export const NOTIFICATION_SEEN_KEY = "ls-notifications-seen"

export type NotificationPrefs = {
  taskAssigned: boolean
  underReview: boolean
  phaseChanged: boolean
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  taskAssigned: true,
  underReview: true,
  phaseChanged: true,
}

export function loadNotificationPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(NOTIFICATION_PREF_KEY)
    if (!raw) return DEFAULT_NOTIFICATION_PREFS
    return {
      ...DEFAULT_NOTIFICATION_PREFS,
      ...(JSON.parse(raw) as Partial<NotificationPrefs>),
    }
  } catch {
    return DEFAULT_NOTIFICATION_PREFS
  }
}

export function saveNotificationPrefs(prefs: NotificationPrefs): void {
  try {
    localStorage.setItem(NOTIFICATION_PREF_KEY, JSON.stringify(prefs))
  } catch {
    // storage unavailable: keep in-memory pref only
  }
}

export function loadSeenNotifications(): number[] {
  try {
    const raw = localStorage.getItem(NOTIFICATION_SEEN_KEY)
    return raw ? (JSON.parse(raw) as number[]) : []
  } catch {
    return []
  }
}

export function saveSeenNotifications(ids: number[]): void {
  try {
    localStorage.setItem(NOTIFICATION_SEEN_KEY, JSON.stringify(ids))
  } catch {
    // storage unavailable: keep in-memory state only
  }
}

export function matchesNotificationPrefs(
  a: Activity,
  prefs: NotificationPrefs,
): boolean {
  if (a.action === "task_assigned") return prefs.taskAssigned
  if (a.action === "task_status_changed") return prefs.underReview
  if (a.action === "phase_changed") return prefs.phaseChanged
  return false
}

export type NotificationFeed = {
  activities: Activity[]
  memberNames: Map<number, string>
  projectsById: Map<number, string>
}

export async function loadNotificationFeed(
  userIdParam: string,
  limitPerProject = 20,
): Promise<NotificationFeed> {
  const projects = await projectServices.getAll()
  const ids = projects.map((p) => p.project_id)
  const [actsByProject, membersByProject] = await Promise.all([
    settlePerProject(ids, async (pid) => {
      const page = await activityServices.getByProject(pid, 1, limitPerProject)
      return page.activities
    }),
    settlePerProject(ids, (pid) => projectServices.getMembers(pid)),
  ])
  const merged = ids
    .flatMap((pid) => actsByProject.get(pid) ?? [])
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .filter((a) => a.actor_id !== Number(userIdParam))
  const index = buildMemberIndex(membersByProject)
  return {
    activities: merged,
    memberNames: new Map(
      [...index.entries()].map(([uid, m]) => [uid, m.username]),
    ),
    projectsById: new Map(projects.map((p) => [p.project_id, p.name])),
  }
}
