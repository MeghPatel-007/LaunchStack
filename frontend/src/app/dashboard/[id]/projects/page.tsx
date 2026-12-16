import { ProjectsClient } from "@/components/dashboard-seline/projects-client"

export default async function ProjectsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  return <ProjectsClient basePath={`/dashboard/${id}`} />
}
