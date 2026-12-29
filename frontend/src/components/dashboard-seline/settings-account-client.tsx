"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { toast } from "sonner"

import { Avatar } from "@/components/seline/avatar"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { formatDateTime } from "@/lib/format-date"
import {
  getCurrentUser,
  updateCurrentUser,
} from "@/lib/services/authService"

export function SettingsAccountClient() {
  const { id } = useParams<{ id: string }>()
  const base = `/dashboard/${id}`

  const [username, setUsername] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [createdAt, setCreatedAt] = React.useState("")
  const [userId, setUserId] = React.useState<number | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const me = await getCurrentUser()
        if (cancelled) return
        setUsername(me.username)
        setEmail(me.email)
        setCreatedAt(me.created_at)
        setUserId(me.userId)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load account.",
          )
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !email.trim()) {
      toast.error("Name and email are required.")
      return
    }
    try {
      setIsSaving(true)
      const updated = await updateCurrentUser({
        username: username.trim(),
        email: email.trim(),
      })
      setUsername(updated.username)
      setEmail(updated.email)
      toast.success("Profile updated")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update profile.",
      )
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-10 px-6 pt-4 pb-12 lg:px-8">
      <div>
        <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
          Account settings
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
          Your profile details for this workspace.
        </p>
      </div>

      <nav
        aria-label="Settings"
        className="border-border flex gap-8 border-b border-dashed"
      >
        <Link
          href={`${base}/settings/account`}
          aria-current="page"
          className="text-cyan-edge -mb-px border-b border-dashed border-current pb-2.5 text-[13px] font-medium tracking-wide uppercase"
        >
          Account
        </Link>
        <Link
          href={`${base}/settings/notifications`}
          className="text-muted-foreground pb-2.5 text-[13px] font-medium tracking-wide uppercase hover:text-foreground"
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
        <div className="flex items-center gap-3 border-b border-dashed pb-4">
          <Avatar name={username || "User"} size={40} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{username}</p>
            <p className="text-muted-foreground truncate text-[13px]">{email}</p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-5 flex max-w-md flex-col gap-5"
        >
          <Field>
            <FieldLabel htmlFor="account-name">Name *</FieldLabel>
            <Input
              id="account-name"
              value={username}
              disabled={isSaving}
              onChange={(e) => setUsername(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="account-email">Email *</FieldLabel>
            <Input
              id="account-email"
              type="email"
              value={email}
              disabled={isSaving}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>

          <Button
            type="submit"
            disabled={isSaving}
            className="shadow-btn w-fit rounded-full px-4"
          >
            Save changes
          </Button>
        </form>

        <dl className="text-muted-foreground mt-6 space-y-1 text-[13px]">
          {userId !== null ? (
            <p>
              User ID: <span className="text-foreground">LS-{userId}</span>
            </p>
          ) : null}
          {createdAt ? (
            <p>
              Joined:{" "}
              <span className="text-foreground">
                {formatDateTime(createdAt)}
              </span>
            </p>
          ) : null}
        </dl>
      </section>
    </div>
  )
}
