"use client"

import * as React from "react"

import { apiClient } from "@/lib/api/apiClient"
import { projectServices } from "@/lib/services/projectService"

export type SidebarUser = { name: string; email: string; avatar: string }

/**
 * Sidebar data: current user (from /auth/me + first project roster),
 * recent projects, and the project named in the URL segment.
 * All failures fall back to generic labels / empty lists.
 */
export function useSidebarData(projectSegment: string | undefined) {
  const [currentUser, setCurrentUser] = React.useState<SidebarUser>({
    name: "LaunchStack user",
    email: "",
    avatar: "",
  })
  const [recentProjects, setRecentProjects] = React.useState<
    { project_id: number; name: string }[]
  >([])
  const [fetchedProject, setFetchedProject] = React.useState<{
    segment: string
    project_id: number
    name: string
  } | null>(null)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const me = await apiClient<{ userId: number }>("/auth/me")
        if (cancelled) return
        const mine = await projectServices.getAll().catch(() => [])
        if (!cancelled) setRecentProjects(mine.slice(0, 3))
        const first = mine[0]
        if (first) {
          const members = await projectServices
            .getMembers(first.project_id)
            .catch(() => [])
          const found = members.find((m) => m.user_id === me.userId)
          if (!cancelled && found) {
            setCurrentUser({
              name: found.username,
              email: found.email,
              avatar: "",
            })
            return
          }
        }
        if (!cancelled) {
          setCurrentUser({ name: `User ${me.userId}`, email: "", avatar: "" })
        }
      } catch {
        // Keep generic fallback label when /auth/me is unavailable.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  React.useEffect(() => {
    if (!projectSegment || !/^\d+$/.test(projectSegment)) return
    let cancelled = false
    projectServices
      .getById(Number(projectSegment))
      .then((p) => {
        if (!cancelled) {
          setFetchedProject({
            segment: projectSegment,
            project_id: p.project_id,
            name: p.name,
          })
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [projectSegment])

  const apiProject =
    fetchedProject && fetchedProject.segment === projectSegment
      ? fetchedProject
      : null

  return { currentUser, recentProjects, apiProject }
}
