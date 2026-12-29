"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { describeActivityParts, formatActivityTime } from "@/lib/data/activity-label"
import { activityServices } from "@/lib/services/activityService"
import { projectServices } from "@/lib/services/projectService"
import type { Activity } from "@/types/activity"

const PAGE_SIZE = 20

export function ProjectActivityClient({ projectId }: { projectId: number }) {
  const [activities, setActivities] = React.useState<Activity[]>([])
  const [memberNames, setMemberNames] = React.useState<Map<number, string>>(
    new Map(),
  )
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [page, setPage] = React.useState(1)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [pageResult, memberList] = await Promise.all([
          activityServices.getByProject(projectId, 1, 100),
          projectServices.getMembers(projectId).catch(() => []),
        ])
        if (cancelled) return
        setActivities(pageResult.activities)
        setMemberNames(
          new Map(memberList.map((m) => [m.user_id, m.username])),
        )
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load activity.")
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [projectId])

  const totalPages = Math.max(1, Math.ceil(activities.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageRows = activities.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  if (isLoading) {
    return <p className="text-muted-foreground px-6 py-8 text-sm">Loading…</p>
  }

  if (error) {
    return (
      <p role="alert" className="text-destructive px-6 py-8 text-sm">
        {error}
      </p>
    )
  }

  return (
    <div className="space-y-10 px-6 pt-4 pb-12 lg:px-8">
      <div>
        <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
          Activity
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
          What changed in this project, most recent first.
        </p>
      </div>

      <section className="bg-card shadow-card rounded-[10px] border">
        <div className="flex flex-col">
          {pageRows.map((a) => {
            const parts = describeActivityParts(
              a,
              memberNames.get(a.actor_id) ?? null,
            )
            return (
              <div
                key={a.activity_id}
                className="border-border flex items-center justify-between gap-4 border-b border-dashed px-5 py-3.5 last:border-0"
              >
                <p className="min-w-0 truncate text-sm">
                  <span className="font-medium">{parts.actorLabel}</span>{" "}
                  {parts.text}
                </p>
                <span className="text-muted-foreground shrink-0 text-xs">
                  {formatActivityTime(a.created_at)}
                </span>
              </div>
            )
          })}
          {pageRows.length === 0 ? (
            <p className="text-muted-foreground px-5 py-8 text-sm">
              No activity yet.
            </p>
          ) : null}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
          {activities.length.toLocaleString()} events · Page {safePage} of{" "}
          {totalPages}
        </span>
        <div className="ml-auto flex gap-3">
          <Button
            variant="outline"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-full px-4"
          >
            Previous
          </Button>
          <Button
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="shadow-btn rounded-full px-4"
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
