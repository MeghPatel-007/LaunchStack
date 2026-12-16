"use client"

import * as React from "react"

import { Avatar } from "@/components/seline/avatar"
import { StatusBadge } from "@/components/seline/status-badge"
import { projectServices } from "@/lib/services/projectService"
import type { ProjectMember } from "@/types/projectMember"

export function ProjectMembersClient({ projectId }: { projectId: number }) {
  const [members, setMembers] = React.useState<ProjectMember[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const list = await projectServices.getMembers(projectId)
        if (!cancelled) setMembers(list)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load members.")
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [projectId])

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
    <div className="space-y-6 px-6 pt-2 pb-8 lg:px-8">
      <div>
        <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
          Members
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
          People with access to this project and the roles they hold.
        </p>
      </div>

      <section className="bg-card shadow-card rounded-[10px] border">
        <div className="flex flex-col">
          {members.map((m) => (
            <div
              key={m.user_id}
              className="border-border flex items-center gap-3 border-b border-dashed px-5 py-3.5 last:border-0"
            >
              <Avatar name={m.username} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{m.username}</p>
                <p className="text-muted-foreground truncate text-[13px]">
                  {m.email}
                </p>
              </div>
              <StatusBadge
                kind={m.role === "OWNER" ? "done" : "backlog"}
                label={m.role === "OWNER" ? "Owner" : "Member"}
              />
            </div>
          ))}
          {members.length === 0 ? (
            <p className="text-muted-foreground px-5 py-8 text-sm">
              No members yet.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  )
}
