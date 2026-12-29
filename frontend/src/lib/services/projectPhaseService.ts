import { apiClient } from "@/lib/api/apiClient"

import type {
  Phase,
  UpdatePhaseInput,
  CreatePhaseResponse,
  UpdatePhaseResponse,
  DeletePhaseResponse,
} from "@/types/phase"

export type PhaseTaskInput = {
  title: string
  assignee_id?: number | null
  due_date?: string | null
  priority?: import("@/types/task").TaskPriority
}

export type CreatePhaseBody = {
  name: string
  description?: string | null
  deadline?: string | null
  position: number
  tasks: PhaseTaskInput[]
}

export const phaseServices = {
  getAll: (projectId: number) =>
    apiClient<Phase[]>(`/projects/${projectId}/phases`),

  getById: (phaseId: number) =>
    apiClient<Phase>(`/phases/${phaseId}`),

  create: (projectId: number, data: CreatePhaseBody) =>
    apiClient<CreatePhaseResponse & { tasks: unknown[] }>(
      `/projects/${projectId}/phases`,
      {
        method: "POST",
        body: JSON.stringify(data),
      },
    ),

  complete: (phaseId: number) =>
    apiClient<{ msg: string }>(`/phases/${phaseId}/complete`, {
      method: "PUT",
    }),

  update: (phaseId: number, data: UpdatePhaseInput) =>
    apiClient<UpdatePhaseResponse>(`/phases/${phaseId}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  delete: (phaseId: number) =>
    apiClient<DeletePhaseResponse>(`/phases/${phaseId}`, {
      method: "DELETE",
    }),
}
