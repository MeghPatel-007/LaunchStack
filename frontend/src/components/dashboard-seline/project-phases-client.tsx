"use client"

import * as React from "react"

import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { ProgressBar } from "@/components/seline/progress-bar"
import { StatusBadge } from "@/components/seline/status-badge"
import { phaseServices } from "@/lib/services/projectPhaseService"
import { projectServices } from "@/lib/services/projectService"
import { taskServices } from "@/lib/services/taskService"
import { formatDateTime, formatDateOnly } from "@/lib/format-date"
import { phaseProgress, phaseStatusToKind } from "@/lib/badge-utils"
import type { Phase } from "@/types/phase"
import type { ProjectMember } from "@/types/projectMember"
import type { PhaseTaskInput } from "@/lib/services/projectPhaseService"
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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export function ProjectPhasesClient({ projectId }: { projectId: number }) {
  const [phases, setPhases] = React.useState<Phase[]>([])
  const [taskCounts, setTaskCounts] = React.useState<Map<number, { total: number; done: number }>>(
    new Map(),
  )
  const [members, setMembers] = React.useState<Map<number, ProjectMember>>(
    new Map(),
  )
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [createOpen, setCreateOpen] = React.useState(false)
  const [createForm, setCreateForm] = React.useState<{
    name: string
    description: string
    deadline: string
    position: number
    tasks: PhaseTaskInput[]
  }>({
    name: "",
    description: "",
    deadline: "",
    position: 1,
    tasks: [{ title: "", assignee_id: null, due_date: "", priority: "Medium" }],
  })
  const [createErrors, setCreateErrors] = React.useState<Record<string, string>>(
    {},
  )
  const [submitError, setSubmitError] = React.useState("")
  const [isCreating, setIsCreating] = React.useState(false)

  const [nextPosition, setNextPosition] = React.useState(1)

  const fetchData = React.useCallback(async () => {
    const [phaseList, memberList, taskList] = await Promise.all([
      phaseServices.getAll(projectId),
      projectServices.getMembers(projectId).catch(() => [] as ProjectMember[]),
      taskServices.getByProject(projectId).catch(() => []),
    ])
    setPhases([...phaseList].sort((a, b) => a.position - b.position))
    const counts = new Map<number, { total: number; done: number }>()
    for (const t of taskList) {
      if (t.phase_id == null) continue
      const row = counts.get(t.phase_id) ?? { total: 0, done: 0 }
      row.total += 1
      if (t.status === "Done") row.done += 1
      counts.set(t.phase_id, row)
    }
    setTaskCounts(counts)
    setMembers(new Map(memberList.map((m) => [m.user_id, m])))
    const maxPos =
      phaseList.reduce((m, p) => Math.max(m, p.position), 0) + 1
    setNextPosition(maxPos)
  }, [projectId])

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        setIsLoading(true)
        await fetchData()
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load phases.")
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [fetchData])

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

  const addTaskRow = () => {
    setCreateForm((prev) => ({
      ...prev,
      tasks: [
        ...prev.tasks,
        { title: "", assignee_id: null, due_date: "", priority: "Medium" },
      ],
    }))
  }

  const removeTaskRow = (index: number) => {
    if (createForm.tasks.length <= 1) return
    setCreateForm((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((_, i) => i !== index),
    }))
  }

  const updateTaskField = (
    index: number,
    field: keyof PhaseTaskInput,
    value: string | number | null,
  ) => {
    setCreateForm((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t, i) =>
        i === index ? { ...t, [field]: value } : t,
      ),
    }))
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateErrors({})
    setSubmitError("")

    if (!createForm.name.trim()) {
      setCreateErrors({ name: "Phase name is required." })
      return
    }
    if (createForm.tasks.some((t) => !t.title.trim())) {
      setCreateErrors({ tasks: "Every task needs a title." })
      return
    }
    if (!createForm.deadline) {
      setCreateErrors({ deadline: "A deadline is required." })
      return
    }

    const payload = {
      name: createForm.name.trim(),
      description: createForm.description.trim() || null,
      deadline: createForm.deadline,
      position: createForm.position,
      tasks: createForm.tasks.map((t) => ({
        title: t.title.trim(),
        assignee_id: t.assignee_id ?? null,
        due_date: t.due_date || null,
        priority: t.priority,
      })),
    }

    try {
      setIsCreating(true)
      await phaseServices.create(projectId, payload)
      setCreateForm({
        name: "",
        description: "",
        deadline: "",
        position: nextPosition,
        tasks: [{ title: "", assignee_id: null, due_date: "", priority: "Medium" }],
      })
      setCreateErrors({})
      setSubmitError("")
      setCreateOpen(false)
      toast.success('Phase created')
      await fetchData()
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to create phase.",
      )
    } finally {
      setIsCreating(false)
    }
  }

  const handleComplete = async (phaseId: number) => {
    if (!window.confirm("Mark this phase as completed?")) return
    try {
      await phaseServices.complete(phaseId)
      toast.success('Phase marked completed')
      await fetchData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to complete phase.')
    }
  }

  const handleDelete = async (phaseId: number) => {
    if (!window.confirm("Delete this phase and its tasks?")) return
    try {
      await phaseServices.delete(phaseId)
      toast.success('Phase deleted')
      await fetchData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete phase.')
    }
  }

  return (
    <div className="space-y-10 px-6 pt-4 pb-12 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
            Phases
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
            Phases own tasks. Each completed task moves the phase forward.
          </p>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger
            render={
              <Button variant="default" size="sm" className="shadow-btn rounded-full px-4 cursor-pointer">
                <Plus data-icon="inline-start" />
                Create phase
              </Button>
            }
          />
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Create phase</DialogTitle>
              <DialogDescription>
                Create a phase with its tasks and a deadline. Only the owner can
                create phases.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateSubmit} className="flex flex-col gap-5">
              <Field>
                <FieldLabel htmlFor="phase-name">Name *</FieldLabel>
                <Input
                  id="phase-name"
                  placeholder="Enter phase name"
                  value={createForm.name}
                  disabled={isCreating}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className={createErrors.name ? "border-destructive" : ""}
                />
                {createErrors.name && (
                  <p className="text-sm text-destructive">{createErrors.name}</p>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="phase-description">Description</FieldLabel>
                <Input
                  id="phase-description"
                  placeholder="Describe this phase"
                  value={createForm.description}
                  disabled={isCreating}
                  onChange={(e) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="phase-deadline">Deadline *</FieldLabel>
                <Input
                  id="phase-deadline"
                  type="date"
                  value={createForm.deadline}
                  disabled={isCreating}
                  onChange={(e) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      deadline: e.target.value,
                    }))
                  }
                  className={createErrors.deadline ? "border-destructive" : ""}
                />
                {createErrors.deadline && (
                  <p className="text-sm text-destructive">{createErrors.deadline}</p>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="phase-position">Position</FieldLabel>
                <Input
                  id="phase-position"
                  type="number"
                  value={String(createForm.position)}
                  disabled={isCreating}
                  onChange={(e) => {
                    const v = Number(e.target.value)
                    setCreateForm((prev) => ({
                      ...prev,
                      position: Number.isNaN(v) || v <= 0 ? 1 : v,
                    }))
                  }}
                />
              </Field>

              <div className="border border-border rounded-lg p-4">
                <div className="flex items-start justify-between gap-2 mb-3">
                  <h3 className="text-sm font-medium text-foreground">Tasks</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addTaskRow}
                    disabled={isCreating}
                  >
                    + Add task
                  </Button>
                </div>
                {createForm.tasks.map((t, index) => (
                  <div
                    key={index}
                    className="grid gap-3 items-end mb-3 sm:grid-cols-[1fr_160px_140px_140px_auto]"
                  >
                    <Field className="col-span-full sm:col-span-1">
                      <FieldLabel htmlFor={`task-title-${index}`}>Title *</FieldLabel>
                      <Input
                        id={`task-title-${index}`}
                        placeholder="Task title"
                        value={t.title}
                        disabled={isCreating}
                        onChange={(e) =>
                          updateTaskField(index, "title", e.target.value)
                        }
                        className={createErrors.tasks ? "border-destructive" : ""}
                      />
                    </Field>
                    <Field className="col-span-full sm:col-span-1">
                      <FieldLabel htmlFor={`task-assignee-${index}`}>Assignee</FieldLabel>
                      <Select
                        value={String(t.assignee_id ?? "")}
                        disabled={isCreating}
                        onValueChange={(value) =>
                          updateTaskField(
                            index,
                            "assignee_id",
                            value === "" ? null : Number(value),
                          )
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Unassigned" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            <SelectItem key="none" value="">
                              Unassigned
                            </SelectItem>
                            {[...members.values()].map((m) => (
                              <SelectItem
                                key={m.user_id}
                                value={String(m.user_id)}
                              >
                                {m.username}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field className="col-span-full sm:col-span-1">
                      <FieldLabel htmlFor={`task-due-${index}`}>Due date</FieldLabel>
                      <Input
                        id={`task-due-${index}`}
                        type="date"
                        value={t.due_date ?? ""}
                        disabled={isCreating}
                        onChange={(e) =>
                          updateTaskField(index, "due_date", e.target.value)
                        }
                      />
                    </Field>
                    <Field className="col-span-full sm:col-span-1">
                      <FieldLabel htmlFor={`task-prio-${index}`}>Priority</FieldLabel>
                      <Select
                        value={t.priority}
                        disabled={isCreating}
                        onValueChange={(value) =>
                          updateTaskField(index, "priority", value)
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder={t.priority} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectGroup>
                            {["Low", "Medium", "High", "Critical"].map((p) => (
                              <SelectItem key={p} value={p}>
                                {p}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </Field>
                    <div className="col-span-full sm:col-span-1 flex items-end">
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon-sm"
                        onClick={() => removeTaskRow(index)}
                        disabled={isCreating || createForm.tasks.length <= 1}
                        aria-label="Remove task"
                      >
                        <Trash2 size={16} />
                        <span className="sr-only">Remove task</span>
                      </Button>
                    </div>
                  </div>
                ))}
                {createErrors.tasks && (
                  <p className="text-sm text-destructive mt-2">
                    {createErrors.tasks}
                  </p>
                )}
              </div>

              {submitError && (
                <p className="text-sm text-destructive">{submitError}</p>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isCreating}
                  onClick={() => setCreateOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isCreating}
                  className="shadow-btn rounded-full px-4"
                >
                  Create phase
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {phases.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No phases yet. Create a phase (with at least one task) to begin.
        </p>
      ) : (
        <div className="grid gap-4">
          {phases.map((phase) => {
            const pct = phaseProgress(phase.status)
            const counts = taskCounts.get(phase.phase_id)
            const total = counts?.total ?? 0
            const done = counts?.done ?? 0
            const timing = [
              phase.deadline ? `Deadline ${formatDateOnly(phase.deadline)}` : null,
              phase.updated_at ? `Updated ${formatDateTime(phase.updated_at)}` : null,
              phase.created_at ? `Created ${formatDateTime(phase.created_at)}` : null,
            ]
              .filter(Boolean)
              .join(" · ")
            return (
              <section
                key={phase.phase_id}
                className="bg-card shadow-card rounded-[10px] border p-6 animate-phase-enter"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <h2 className="text-base font-medium">{phase.name}</h2>
                    {phase.description && (
                      <p className="text-muted-foreground text-[11px] tracking-wide uppercase mt-1">
                        {phase.description}
                      </p>
                    )}
                  </div>
                  <StatusBadge {...phaseStatusToKind(phase.status)} />
                </div>

                <div className="mb-3" aria-label={`Phase progress ${pct} percent`}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[11px] font-medium tracking-wide uppercase text-muted-foreground">
                      Phase progress
                    </p>
                    <p className="text-sm font-medium">
                      {done} of {total} tasks done · {pct}%
                    </p>
                  </div>
                  <ProgressBar pct={pct} className="mt-2 w-full" />
                  {timing ? (
                    <p className="text-muted-foreground mt-2 text-xs">{timing}</p>
                  ) : null}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleComplete(phase.phase_id)}
                    disabled={
                      phase.status === "COMPLETED" || isCreating
                    }
                    className="rounded-full px-3"
                  >
                    Mark completed
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon-sm"
                    onClick={() => handleDelete(phase.phase_id)}
                    disabled={isCreating}
                    aria-label={`Delete ${phase.name}`}
                  >
                    <Trash2 size={16} />
                    <span className="sr-only">Delete phase</span>
                  </Button>
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
