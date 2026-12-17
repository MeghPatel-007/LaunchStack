import { notFound } from "next/navigation"

import { ProjectActivityClient } from "@/components/dashboard-seline/project-activity-client"
import { parseProjectId } from "@/lib/projects/parse-project-id"

export default async function ProjectActivityPage({
  params,
}: {
  params: Promise<{ id: string; projectId: string }>
}) {
  const { projectId } = await params
  const parsed = parseProjectId(projectId)

  if (parsed === null) {
    notFound()
  }

  return <ProjectActivityClient projectId={parsed} />
}
