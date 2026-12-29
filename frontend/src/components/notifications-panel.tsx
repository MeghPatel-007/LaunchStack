"use client"

import * as React from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { formatDateTime } from "@/lib/format-date"
import { describeActivityParts } from "@/lib/data/activity-label"
import {
  loadNotificationFeed,
  loadSeenNotifications,
  matchesNotificationPrefs,
  saveSeenNotifications,
  type NotificationPrefs,
} from "@/lib/notifications"
import type { Activity } from "@/types/activity"

function PrefsDescription({ prefs }: { prefs: NotificationPrefs }) {
  const on = [
    prefs.taskAssigned ? "task assigned" : null,
    prefs.underReview ? "under review" : null,
    prefs.phaseChanged ? "phase changes" : null,
  ].filter(Boolean)
  return (
    <>
      Showing:{" "}
      {on.length > 0 ? on.join(", ") : "nothing (all preferences off)"}.{" "}
      <Link
        href="#notifications-settings"
        className="underline underline-offset-4 hover:text-foreground"
      >
        Manage preferences
      </Link>
    </>
  )
}

export function NotificationsPanel({
  open,
  onOpenChange,
  id,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  id: string
}) {
  const base = `/dashboard/${id}`

  const [prefs, setPrefs] = React.useState<NotificationPrefs>({
    taskAssigned: true,
    underReview: true,
    phaseChanged: true,
  })
  const [activities, setActivities] = React.useState<Activity[]>([])
  const [memberNames, setMemberNames] = React.useState<Map<number, string>>(
    new Map(),
  )
  const [projectsById, setProjectsById] = React.useState<Map<number, string>>(
    new Map(),
  )
  const [seen, setSeen] = React.useState<number[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!open) return
    let cancelled = false
    ;(async () => {
      try {
        setIsLoading(true)
        setError(null)
        const { loadNotificationPrefs } = await import(
          "@/lib/notifications"
        )
        if (!cancelled) setPrefs(loadNotificationPrefs())
        if (!cancelled) setSeen(loadSeenNotifications())
        const feed = await loadNotificationFeed(id, 20)
        if (cancelled) return
        setActivities(feed.activities.slice(0, 30))
        setMemberNames(feed.memberNames)
        setProjectsById(feed.projectsById)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load notifications.",
          )
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [open, id])

  const visible = activities.filter((a) => matchesNotificationPrefs(a, prefs))
  const unread = visible.filter((a) => !seen.includes(a.activity_id))

  const markAllRead = () => {
    const next = visible.map((a) => a.activity_id)
    setSeen(next)
    saveSeenNotifications(next)
    toast.success("All notifications marked as read")
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-sm">
        <SheetHeader className="border-b border-dashed pb-4">
          <SheetTitle>Notifications</SheetTitle>
          <SheetDescription>
            <PrefsDescription prefs={prefs} />
          </SheetDescription>
        </SheetHeader>

        <div className="flex items-center justify-between px-4">
          <p className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
            {unread.length > 0
              ? `${unread.length} unread`
              : "All caught up"}
          </p>
          <Button
            variant="outline"
            size="sm"
            disabled={unread.length === 0}
            onClick={markAllRead}
            className="rounded-full px-3"
          >
            Mark all read
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          {isLoading ? (
            <p className="text-muted-foreground py-8 text-sm">Loading…</p>
          ) : error ? (
            <p role="alert" className="text-destructive py-8 text-sm">
              {error}
            </p>
          ) : visible.length === 0 ? (
            <p className="text-muted-foreground py-8 text-sm">
              No notifications match your preferences.
            </p>
          ) : (
            <div className="flex flex-col">
              {visible.map((a) => {
                const parts = describeActivityParts(
                  a,
                  memberNames.get(a.actor_id) ?? null,
                )
                const isUnread = !seen.includes(a.activity_id)
                const projectName = projectsById.get(a.project_id)
                return (
                  <div
                    key={a.activity_id}
                    className="border-border border-b border-dashed py-3.5 last:border-0"
                  >
                    <p className="text-sm">
                      <span className="font-medium">{parts.actorLabel}</span>{" "}
                      {parts.text}
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      {isUnread ? (
                        <span className="bg-primary size-2 rounded-full" />
                      ) : null}
                      <span className="text-muted-foreground text-xs">
                        {formatDateTime(a.created_at)}
                      </span>
                      {projectName ? (
                        <span className="text-muted-foreground text-xs">
                          · {projectName}
                        </span>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="border-t border-dashed p-4">
          <Button
            variant="outline"
            nativeButton={false}
            className="w-full rounded-full"
            render={
              <Link
                href={`${base}/settings/notifications`}
                onClick={() => onOpenChange(false)}
              />
            }
          >
            Notification preferences
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
