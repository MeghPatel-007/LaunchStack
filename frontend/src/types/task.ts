export type TaskStatus =
  | "Backlog"
  | "To do"
  | "In progress"
  | "In review"
  | "Done"

export type TaskPriority = "Low" | "Medium" | "High" | "Critical"

export type Task = {
  task_id: number
  project_id: number
  title: string
  status: TaskStatus
  priority: TaskPriority
  assignee_id: number | null
  due_date: string | null
  created_at: string
  updated_at: string
}

export const TASK_STATUSES: TaskStatus[] = [
  "Backlog",
  "To do",
  "In progress",
  "In review",
  "Done",
]
