"use client"

import * as React from "react"

import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { Avatar } from "@/components/seline/avatar"
import { StatusBadge } from "@/components/seline/status-badge"
import { projectServices } from "@/lib/services/projectService"
import { memberRoleToKind } from "@/lib/badge-utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import type { AddProjectMemberInput, ProjectMember } from "@/types/projectMember"

export function ProjectMembersClient({ projectId }: { projectId: number }) {
  const [members, setMembers] = React.useState<ProjectMember[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [addOpen, setAddOpen] = React.useState(false)
  const [rawUserId, setRawUserId] = React.useState("")
  const [addError, setAddError] = React.useState("")
  const [isAdding, setIsAdding] = React.useState(false)

  const [transferOpen, setTransferOpen] = React.useState(false)
  const [transferTarget, setTransferTarget] = React.useState<number | null>(null)
  const [transferError, setTransferError] = React.useState("")
  const [isTransferring, setIsTransferring] = React.useState(false)

  const fetchMembers = React.useCallback(async () => {
    const list = await projectServices.getMembers(projectId)
    setMembers(list)
  }, [projectId])

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        setIsLoading(true)
        await fetchMembers()
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load members.",
          )
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [fetchMembers])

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

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddError("")

    const userId = Number(rawUserId)
    if (!rawUserId.trim() || Number.isNaN(userId)) {
      setAddError("Enter a valid user ID.")
      return
    }

    const payload: AddProjectMemberInput = { userId }

    try {
      setIsAdding(true)
      await projectServices.addMember(projectId, payload)
      setRawUserId("")
      setAddError("")
      setAddOpen(false)
      toast.success('Member added')
      await fetchMembers()
    } catch (err) {
      setAddError(
        err instanceof Error ? err.message : "Failed to add member.",
      )
    } finally {
      setIsAdding(false)
    }
  }

  const handleRemove = async (userId: number) => {
    if (!window.confirm("Remove this member from the project?")) return
    try {
      await projectServices.deleteMember(projectId, userId)
      toast.success('Member removed')
      await fetchMembers()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove member.')
    }
  }

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault()
    setTransferError("")
    if (!transferTarget) return
    try {
      setIsTransferring(true)
      await projectServices.transferOwnership(projectId, transferTarget)
      setTransferOpen(false)
      setTransferTarget(null)
      setTransferError("")
      toast.success('Ownership transferred')
      await fetchMembers()
    } catch (err) {
      setTransferError(
        err instanceof Error ? err.message : "Failed to transfer ownership.",
      )
    } finally {
      setIsTransferring(false)
    }
  }

  return (
    <div className="space-y-10 px-6 pt-4 pb-12 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
            Members
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
            People with access to this project and the roles they hold.
          </p>
        </div>

        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger
            render={
              <Button variant="default" size="sm" className="shadow-btn rounded-full px-4 cursor-pointer">
                <Plus data-icon="inline-start" />
                Add member
              </Button>
            }
          />
          <DialogContent className="sm:max-w-[525px]">
            <DialogHeader>
              <DialogTitle>Add member</DialogTitle>
              <DialogDescription>
                Invite a user to this project by their user ID.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddSubmit} className="flex flex-col gap-5">
              <Field>
                <FieldLabel htmlFor="member-user-id">User ID *</FieldLabel>
                <Input
                  id="member-user-id"
                  type="number"
                  placeholder="Enter user ID"
                  value={rawUserId}
                  disabled={isAdding}
                  onChange={(e) => setRawUserId(e.target.value)}
                />
              </Field>

              {addError && <p className="text-sm text-destructive">{addError}</p>}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isAdding}
                  onClick={() => setAddOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isAdding} className="shadow-btn rounded-full px-4">
                  Add member
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
          <DialogTrigger
            render={
              <button className="hidden" aria-hidden="true">
                transfer
              </button>
            }
          />
          <DialogContent className="sm:max-w-[525px]">
            <DialogHeader>
              <DialogTitle>Transfer ownership</DialogTitle>
              <DialogDescription>
                Make {transferTarget ? members.find((m) => m.user_id === transferTarget)?.username : ""} the new owner. You will become a member.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleTransfer} className="flex flex-col gap-5">
              {transferError && <p className="text-sm text-destructive">{transferError}</p>}
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isTransferring}
                  onClick={() => setTransferOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isTransferring || !transferTarget}
                  className="shadow-btn rounded-full px-4"
                >
                  Transfer ownership
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <section className="bg-card shadow-card rounded-[10px] border">
        <div className="flex flex-col">
          {members.map((m) => (
            <div
              key={m.user_id}
              className="border-border flex items-center justify-between gap-3 border-b border-dashed px-5 py-3.5 last:border-0"
            >
              <div className="flex items-center gap-3">
                <Avatar name={m.username} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{m.username}</p>
                  <p className="text-muted-foreground truncate text-[13px]">
                    {m.email}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge {...memberRoleToKind(m.role)} />
                {m.role === "MEMBER" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTransferTarget(m.user_id)
                      setTransferOpen(true)
                    }}
                    disabled={isTransferring}
                  >
                    Make owner
                  </Button>
                )}
                <Button
                  variant="destructive"
                  size="icon-sm"
                  onClick={() => handleRemove(m.user_id)}
                  aria-label={`Remove ${m.username}`}
                >
                  <Trash2 size={16} />
                  <span className="sr-only">Remove member</span>
                </Button>
              </div>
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
