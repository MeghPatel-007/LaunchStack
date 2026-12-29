"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { formatDateTime } from "@/lib/format-date"
import { describeActivityParts } from "@/lib/data/activity-label"
import {
  loadNotificationFeed,
  loadNotificationPrefs,
  loadSeenNotifications,
  matchesNotificationPrefs,
  saveNotificationPrefs,
  saveSeenNotifications,
  DEFAULT_NOTIFICATION_PREFS,
  type NotificationPrefs,
} from "@/lib/notifications"
import type { Activity } from "@/types/activity"

type Prefs = NotificationPrefs
const DEFAULT_PREFS = DEFAULT_NOTIFICATION_PREFS

export function SettingsNotificationsClient() {
  const { id } = useParams<{ id: string }>()
  const base = `/dashboard/${id}`

  const [prefs, setPrefs] = React.useState<Prefs>(() =>
    typeof window === "undefined" ? DEFAULT_PREFS : loadNotificationPrefs(),
  )
  const [activities, setActivities] = React.useState<Activity[]>([])
  const [memberNames, setMemberNames] = React.useState<Map<number, string>>(
    new Map(),
  )
  const [seen, setSeen] = React.useState<number[]>(() =>
    typeof window === "undefined" ? [] : loadSeenNotifications(),
  )
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const feed = await loadNotificationFeed(id, 20)
        if (cancelled) return
        setActivities(feed.activities.slice(0, 30))
        setMemberNames(feed.memberNames)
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
  }, [id])

  const visible = activities.filter((a) => matchesNotificationPrefs(a, prefs))
  const unread = visible.filter((a) => !seen.includes(a.activity_id))

  const updatePref = (key: keyof Prefs) => (value: boolean) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value }
      saveNotificationPrefs(next)
      return next
    })
    toast.success(value ? "Notifications on" : "Notifications off")
  }

  const markAllRead = () => {
    const next = visible.map((a) => a.activity_id)
    setSeen(next)
    saveSeenNotifications(next)
    toast.success("All notifications marked as read")
  }

  const rows: Array<{
    key: keyof Prefs
    title: string
    description: string
  }> = [
    {
      key: "taskAssigned",
      title: "Task assigned",
      description: "When a task is assigned to you or a teammate.",
    },
    {
      key: "underReview",
      title: "Under review",
      description: "When a task is submitted for review or approved.",
    },
    {
      key: "phaseChanged",
      title: "Phase changes",
      description: "When a phase progresses or is completed.",
    },
  ]

  return (
    <div className="space-y-10 px-6 pt-4 pb-12 lg:px-8">
      <div>
        <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
          Notifications
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
          Choose what notifies you, and catch up on recent activity.
        </p>
      </div>

      <nav
        aria-label="Settings"
        className="border-border flex gap-8 border-b border-dashed"
      >
        <Link
          href={`${base}/settings/account`}
          className="text-muted-foreground pb-2.5 text-[13px] font-medium tracking-wide uppercase hover:text-foreground"
        >
          Account
        </Link>
        <Link
          href={`${base}/settings/notifications`}
          aria-current="page"
          className="text-cyan-edge -mb-px border-b border-dashed border-current pb-2.5 text-[13px] font-medium tracking-wide uppercase"
        >
          Notifications
        </Link>
        <Link
          href={`${base}/help`}
          className="text-muted-foreground pb-2.5 text-[13px] font-medium tracking-wide uppercase hover:text-foreground"
        >
          Help
        </Link>
      </nav>

      <section className="bg-card shadow-card rounded-[10px] border p-6">
        <h2 className="text-base font-medium">Preferences</h2>
        <div className="mt-2 flex flex-col divide-y divide-dashed divide-border">
          {rows.map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium">{row.title}</p>
                <p className="text-muted-foreground mt-0.5 text-[13px]">
                  {row.description}
                </p>
              </div>
              <Switch
                checked={prefs[row.key]}
                onCheckedChange={updatePref(row.key)}
                aria-label={row.title}
              />
            </div>
          ))}
        </div>
      </section>

      <section className="bg-card shadow-card rounded-[10px] border">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed px-5 py-4">
          <h2 className="text-base font-medium">
            Recent notifications
            {unread.length > 0 ? (
              <span className="text-muted-foreground ml-2 text-[13px] font-normal">
                {unread.length} unread
              </span>
            ) : null}
          </h2>
          <Button
            variant="outline"
            size="sm"
            disabled={unread.length === 0}
            onClick={markAllRead}
            className="rounded-full px-4"
          >
            Mark all read
          </Button>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground px-5 py-8 text-sm">Loading…</p>
        ) : error ? (
          <p role="alert" className="text-destructive px-5 py-8 text-sm">
            {error}
          </p>
        ) : visible.length === 0 ? (
          <p className="text-muted-foreground px-5 py-8 text-sm">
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
              return (
                <div
                  key={a.activity_id}
                  className="border-border flex items-center justify-between gap-4 border-b border-dashed px-5 py-3.5 last:border-0"
                >
                  <p className="min-w-0 truncate text-sm">
                    <span className="font-medium">{parts.actorLabel}</span>{" "}
                    {parts.text}
                  </p>
                  <span className="flex shrink-0 items-center gap-3">
                    {isUnread ? (
                      <span className="bg-primary size-2 rounded-full" />
                    ) : null}
                    <span className="text-muted-foreground text-xs">
                      {formatDateTime(a.created_at)}
                    </span>
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
