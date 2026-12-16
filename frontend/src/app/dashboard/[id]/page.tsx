import Link from "next/link"

export default async function DashboardHome({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const base = `/dashboard/${id}`

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-10 md:px-6">
      <h1 className="text-2xl font-medium tracking-wide uppercase">
        Dashboard
      </h1>
      <p className="text-muted-foreground text-sm">
        Clean slate — design rebuild pending. Your projects and tasks are
        fully functional below.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link
          href={`${base}/projects`}
          className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-5 py-2 text-xs font-medium tracking-wide uppercase"
        >
          Projects
        </Link>
        <Link
          href={`${base}/tasks`}
          className="border-border hover:bg-muted rounded-full border px-5 py-2 text-xs font-medium tracking-wide uppercase"
        >
          Tasks
        </Link>
      </div>
    </div>
  )
}
