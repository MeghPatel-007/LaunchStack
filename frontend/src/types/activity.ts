export type ActivityAction =
  | "project_created"
  | "member_added"
  | "task_created"
  | "task_assigned"
  | "task_status_changed"
  | "phase_changed"

export type Activity = {
  activity_id: number
  project_id: number
  actor_id: number
  action: ActivityAction
  target_type: string
  target_id: number
  metadata: Record<string, unknown> | null
  created_at: string
}

export type ActivityPage = {
  activities: Activity[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}
