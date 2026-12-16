import { DashboardHomeClient } from "@/components/dashboard-seline/dashboard-home-client"

export default async function DashboardHome({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const userId = Number(id)

  return (
    <DashboardHomeClient
      base={`/dashboard/${id}`}
      userId={Number.isInteger(userId) ? userId : 0}
    />
  )
}
