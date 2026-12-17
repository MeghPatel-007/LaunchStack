import { apiClient } from "@/lib/api/apiClient"

import type { ActivityPage } from "@/types/activity"

export const activityServices = {
  getByProject: (projectId: number, page = 1, limit = 10) =>
    apiClient<ActivityPage>("/activities", {
      params: { projectId, page, limit },
    }),
}
