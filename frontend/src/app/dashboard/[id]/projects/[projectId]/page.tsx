import { notFound } from "next/navigation"

import { ProjectDetailClient } from "@/components/dashboard-seline/project-detail-client"
import { parseProjectId } from "@/lib/projects/parse-project-id"

export default async function ProjectOverviewPage({
  params,
}: {
  params: Promise<{ id: string; projectId: string }>
}) {
  const { projectId } = await params
  const parsed = parseProjectId(projectId)

  if (parsed === null) {
    notFound()
  }

  return <ProjectDetailClient projectId={parsed} />
}
