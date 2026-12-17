import { notFound } from "next/navigation"

import { ProjectPhasesClient } from "@/components/dashboard-seline/project-phases-client"
import { parseProjectId } from "@/lib/projects/parse-project-id"

export default async function ProjectPhasesPage({
  params,
}: {
  params: Promise<{ id: string; projectId: string }>
}) {
  const { projectId } = await params
  const parsed = parseProjectId(projectId)

  if (parsed === null) {
    notFound()
  }

  return <ProjectPhasesClient projectId={parsed} />
}
