import { notFound } from "next/navigation"

import { ProjectMembersClient } from "@/components/dashboard-seline/project-members-client"
import { parseProjectId } from "@/lib/projects/parse-project-id"

export default async function ProjectMembersPage({
  params,
}: {
  params: Promise<{ id: string; projectId: string }>
}) {
  const { projectId } = await params
  const parsed = parseProjectId(projectId)

  if (parsed === null) {
    notFound()
  }

  return <ProjectMembersClient projectId={parsed} />
}
