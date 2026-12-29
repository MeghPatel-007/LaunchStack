export type TaskStatus = "Under Work" | "Under Review" | "Done"

export type TaskPriority = "Low" | "Medium" | "High" | "Critical"

export type Task = {
  task_id: number
  project_id: number
  phase_id: number | null
  title: string
  status: TaskStatus
  priority: TaskPriority
  assignee_id: number | null
  due_date: string | null
  review_feedback: string | null
  created_at: string
  updated_at: string
}

export const TASK_STATUSES: TaskStatus[] = [
  "Under Work",
  "Under Review",
  "Done",
]

export type CreateTaskInput = {
  title: string
  status?: TaskStatus
  priority?: TaskPriority
  assignee_id?: number | null
  due_date?: string | null
  phase_id: number
  review_feedback?: string
}
