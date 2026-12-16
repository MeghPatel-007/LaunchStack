import { apiClient } from "@/lib/api/apiClient"

import type { Task } from "@/types/task"

// Read-only by design: task mutation UI is owned separately (see SPEC.md).
export const taskServices = {
  getByProject: (projectId: number) =>
    apiClient<Task[]>(`/projects/${projectId}/tasks`),

  getById: (taskId: number) => apiClient<Task>(`/tasks/${taskId}`),
}
