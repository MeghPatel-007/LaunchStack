import { apiClient } from "@/lib/api/apiClient"

import type { CreateTaskInput, Task } from "@/types/task"

export const taskServices = {
  getByProject: (projectId: number, phaseId?: number) =>
    apiClient<Task[]>(
      `/projects/${projectId}/tasks`,
      phaseId !== undefined ? { params: { phase_id: String(phaseId) } } : undefined,
    ),

  getById: (taskId: number) => apiClient<Task>(`/tasks/${taskId}`),

  create: (projectId: number, data: CreateTaskInput & { phase_id: number }) =>
    apiClient<{ msg: string; task: Task }>(
      `/projects/${projectId}/tasks`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    ),

  update: (taskId: number, data: Partial<CreateTaskInput> & { review_feedback?: string }) =>
    apiClient<{ msg: string; task: Task }>(`/tasks/${taskId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  delete: (taskId: number) =>
    apiClient<{ msg: string }>(`/tasks/${taskId}`, {
      method: "DELETE",
    }),
}
