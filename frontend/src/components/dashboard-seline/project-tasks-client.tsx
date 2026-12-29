"use client"

import * as React from "react"

import { Plus } from "lucide-react"
import { toast } from "sonner"

import { Avatar } from "@/components/seline/avatar"
import { StatusBadge } from "@/components/seline/status-badge"
import { projectServices } from "@/lib/services/projectService"
import { phaseServices } from "@/lib/services/projectPhaseService"
import { taskServices } from "@/lib/services/taskService"
import { formatDateOnly } from "@/lib/format-date"
import { taskStatusToKind } from "@/lib/badge-utils"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Phase } from "@/types/phase"
import type { ProjectMember } from "@/types/projectMember"
import type { CreateTaskInput, Task, TaskPriority } from "@/types/task"

const TASK_PRIORITIES: Array<{ value: TaskPriority; label: string }> = [
  { value: "Low", label: "Low" },
  { value: "Medium", label: "Medium" },
  { value: "High", label: "High" },
  { value: "Critical", label: "Critical" },
]

export function ProjectTasksClient({ projectId }: { projectId: number }) {
  const [tasks, setTasks] = React.useState<Task[]>([])
  const [phases, setPhases] = React.useState<Phase[]>([])
  const [members, setMembers] = React.useState<Map<number, ProjectMember>>(
    new Map(),
  )
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [createOpen, setCreateOpen] = React.useState(false)
  const [createForm, setCreateForm] = React.useState<CreateTaskInput>({
    title: "",
    status: "Under Work",
    priority: "Medium",
    assignee_id: null,
    due_date: null,
    phase_id: 0,
  })
  const [createErrors, setCreateErrors] = React.useState<Record<string, string>>(
    {},
  )
  const [submitError, setSubmitError] = React.useState("")
  const [isCreating, setIsCreating] = React.useState(false)

  const [reviewOpen, setReviewOpen] = React.useState(false)
  const [reviewTask, setReviewTask] = React.useState<Task | null>(null)
  const [reviewFeedback, setReviewFeedback] = React.useState("")
  const [isReviewing, setIsReviewing] = React.useState(false)

  const fetchData = React.useCallback(async () => {
    const [taskList, phaseList, memberList] = await Promise.all([
      taskServices.getByProject(projectId),
      phaseServices.getAll(projectId).catch(() => [] as Phase[]),
      projectServices.getMembers(projectId).catch(() => [] as ProjectMember[]),
    ])
    taskList.sort((a, b) => a.title.localeCompare(b.title))
    setTasks(taskList)
    setPhases(
      [...phaseList].sort((a, b) => a.position - b.position),
    )
    setMembers(new Map(memberList.map((m) => [m.user_id, m])))
  }, [projectId])

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        setIsLoading(true)
        await fetchData()
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load tasks.",
          )
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [fetchData])

  const tasksByPhase = React.useMemo(() => {
    const map = new Map<number, Task[]>()
    phases.forEach((p) => map.set(p.phase_id, []))
    tasks.forEach((t) => {
      const list = map.get(t.phase_id ?? 0)
      if (list) list.push(t)
      else map.set(t.phase_id ?? 0, [t])
    })
    return map
  }, [tasks, phases])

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

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateErrors({})
    setSubmitError("")

    if (!createForm.title.trim()) {
      setCreateErrors({ title: "Task title is required." })
      return
    }
    if (!createForm.phase_id || createForm.phase_id <= 0) {
      setCreateErrors({ phase_id: "Select a phase." })
      return
    }

    const payload: CreateTaskInput = {
      title: createForm.title.trim(),
      status: createForm.status,
      priority: createForm.priority,
      assignee_id: createForm.assignee_id ?? null,
      due_date: createForm.due_date ?? null,
      phase_id: createForm.phase_id,
    }

    try {
      setIsCreating(true)
      await taskServices.create(projectId, payload)
      setCreateForm({
        title: "",
        status: "Under Work",
        priority: "Medium",
        assignee_id: null,
        due_date: null,
        phase_id: phases.length ? phases[0].phase_id : 0,
      })
      setCreateErrors({})
      setSubmitError("")
      setCreateOpen(false)
      toast.success('Task created')
      await fetchData()
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to create task.",
      )
    } finally {
      setIsCreating(false)
    }
  }

  const openReview = (task: Task) => {
    setReviewTask(task)
    setReviewFeedback("")
    setReviewOpen(true)
  }

  const handleReviewSubmit = async (e: React.FormEvent, decision: "Done" | "Under Work") => {
    e.preventDefault()
    setSubmitError("")

    if (!reviewTask) return
    if (decision === "Under Work" && !reviewFeedback.trim()) {
      setSubmitError("Review feedback is required when rejecting.")
      return
    }

    try {
      setIsReviewing(true)
      await taskServices.update(reviewTask.task_id, {
        status: decision,
        review_feedback:
          decision === "Under Work" ? reviewFeedback.trim() : undefined,
      })
      setReviewTask(null)
      setReviewFeedback("")
      setReviewOpen(false)
      toast.success(decision === 'Done' ? 'Task approved' : 'Task sent back for rework')
      await fetchData()
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Failed to review task.",
      )
    } finally {
      setIsReviewing(false)
    }
  }

  const handleSubmitForReview = async (task: Task) => {
    try {
      await taskServices.update(task.task_id, { status: "Under Review" })
      toast.success('Task submitted for review')
      await fetchData()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to submit for review.')
    }
  }

  return (
    <div className="space-y-10 px-6 pt-4 pb-12 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
            Tasks
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
            Every task in this project: grouped by phase.
          </p>
        </div>

        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger
            render={
              <Button variant="default" size="sm" className="shadow-btn rounded-full px-4 cursor-pointer">
                <Plus data-icon="inline-start" />
                New task
              </Button>
            }
          />
          <DialogContent className="sm:max-w-[525px]">
            <DialogHeader>
              <DialogTitle>Create task</DialogTitle>
              <DialogDescription>
                Add a new task under a phase.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateSubmit} className="flex flex-col gap-5">
              <Field>
                <FieldLabel htmlFor="task-title">Title *</FieldLabel>
                <Input
                  id="task-title"
                  placeholder="Enter task title"
                  value={createForm.title}
                  disabled={isCreating}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className={createErrors.title ? "border-destructive" : ""}
                />
                {createErrors.title && (
                  <p className="text-sm text-destructive">{createErrors.title}</p>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="task-phase">Phase *</FieldLabel>
                <Select
                  value={String(createForm.phase_id)}
                  disabled={isCreating}
                  onValueChange={(value) => {
                    setCreateForm((prev) => ({
                      ...prev,
                      phase_id: value === "" ? 0 : Number(value),
                    }))
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a phase" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {phases.map((p) => (
                        <SelectItem key={p.phase_id} value={String(p.phase_id)}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {createErrors.phase_id && (
                  <p className="text-sm text-destructive">{createErrors.phase_id}</p>
                )}
              </Field>

              <FieldGroup className="grid gap-4 md:grid-cols-3">
                <Field>
                  <FieldLabel htmlFor="task-priority">Priority</FieldLabel>
                  <Select
                    value={createForm.priority}
                    disabled={isCreating}
                    onValueChange={(value) => {
                      if (value) {
                        setCreateForm((prev) => ({ ...prev, priority: value }))
                      }
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={createForm.priority} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {TASK_PRIORITIES.map((p) => (
                          <SelectItem key={p.value} value={p.value}>
                            {p.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="task-assignee">Assignee</FieldLabel>
                  <Select
                    value={String(createForm.assignee_id ?? "")}
                    disabled={isCreating}
                    onValueChange={(value) => {
                      setCreateForm((prev) => ({
                        ...prev,
                        assignee_id:
                          value === "" ? null : Number(value),
                      }))
                    }}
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
                          <SelectItem key={m.user_id} value={String(m.user_id)}>
                            {m.username}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="task-due-date">Due date</FieldLabel>
                  <Input
                    id="task-due-date"
                    type="date"
                    value={createForm.due_date ?? ""}
                    disabled={isCreating}
                    onChange={(e) =>
                      setCreateForm((prev) => ({
                        ...prev,
                        due_date: e.target.value || null,
                      }))
                    }
                  />
                </Field>
              </FieldGroup>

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
                  disabled={isCreating || phases.length === 0}
                  className="shadow-btn rounded-full px-4"
                >
                  Create task
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
          <DialogTrigger
            render={
              <button className="hidden" aria-hidden="true">
                review
              </button>
            }
          />
          <DialogContent className="sm:max-w-[525px]">
            <DialogHeader>
              <DialogTitle>Review task</DialogTitle>
              <DialogDescription>
                {reviewTask ? `Review "{reviewTask.title}".` : ""}
              </DialogDescription>
            </DialogHeader>
            <form className="flex flex-col gap-5">
              <Field>
                <FieldLabel htmlFor="review-feedback">Feedback *</FieldLabel>
                <Input
                  id="review-feedback"
                  placeholder="Approved, or describe required improvements"
                  value={reviewFeedback}
                  disabled={isReviewing}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                />
              </Field>

              {submitError && (
                <p className="text-sm text-destructive">{submitError}</p>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isReviewing}
                  onClick={() => setReviewOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={(e) => handleReviewSubmit(e, "Done")}
                  disabled={isReviewing}
                  className="shadow-btn rounded-full px-4"
                >
                  Approve (Complete)
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={(e) => handleReviewSubmit(e, "Under Work")}
                  disabled={isReviewing}
                  className="rounded-full px-4"
                >
                  Reject (Redo)
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {phases.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No phases yet. Create a phase first, then add tasks.
        </p>
      ) : (
        <div className="grid gap-4">
          {phases.map((phase) => {
            const phaseTasks = tasksByPhase.get(phase.phase_id) ?? []
            const doneCount = phaseTasks.filter((t) => t.status === "Done").length
            const pct = phaseTasks.length
              ? Math.round((doneCount / phaseTasks.length) * 100)
              : 0
            return (
              <section
                key={phase.phase_id}
                className="bg-card shadow-card rounded-[10px] border p-6"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <h2 className="text-base font-medium">{phase.name}</h2>
                    <p className="text-muted-foreground text-[11px] tracking-wide uppercase">
                      Phase progress: {doneCount} of {phaseTasks.length} tasks done · {pct}%
                    </p>
                    {phase.deadline ? (
                      <p className="text-muted-foreground mt-1 text-xs">
                        Deadline {formatDateOnly(phase.deadline)}
                      </p>
                    ) : null}
                  </div>
                  <StatusBadge
                    kind={
                      phase.status === "COMPLETED"
                        ? "done"
                        : phase.status === "IN_PROGRESS"
                          ? "progress"
                          : "pending"
                    }
                    label={phase.status}
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="text-[11px] font-medium tracking-wide uppercase text-muted-foreground border-b border-border">
                        <th className="text-left pb-2 pr-4">Task</th>
                        <th className="text-left pb-2 pr-4">Status</th>
                        <th className="text-left pb-2 pr-4">Priority</th>
                        <th className="text-left pb-2">Assignee</th>
                      </tr>
                    </thead>
                    <tbody>
                      {phaseTasks.map((t) => {
                        const assignee =
                          t.assignee_id !== null
                            ? members.get(t.assignee_id)
                            : undefined
                        return (
                          <tr
                            key={t.task_id}
                            className="border-b border-border last:border-0 animate-task-enter"
                          >
                            <td className="py-3 pr-4">
                              <p className="truncate text-sm font-medium">{t.title}</p>
                              {t.review_feedback && (
                                <p className="text-xs text-destructive mt-1">
                                  Feedback: {t.review_feedback}
                                </p>
                              )}
                            </td>
                            <td className="py-3 pr-4">
                              <StatusBadge
                                kind={taskStatusToKind(t.status)}
                                label={t.status}
                                className="transition-colors duration-150 ease-[var(--ease-out)]"
                              />
                            </td>
                            <td className="py-3 pr-4">
                              <span className={t.priority === "Critical"
                                ? "text-foreground font-medium"
                                : t.priority === "High"
                                  ? "font-medium"
                                  : "text-muted-foreground"
                              }>
                                {t.priority}
                              </span>
                            </td>
                            <td className="py-3">
                              <div className="flex items-center gap-2">
                                {assignee ? (
                                  <>
                                    <Avatar name={assignee.username} size={24} />
                                    <span className="truncate text-[13px]">
                                      {assignee.username}
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-muted-foreground text-[13px]">
                                    Unassigned
                                  </span>
                                )}
                              </div>
                              <div className="mt-2 flex gap-2">
                                {t.status !== "Under Review" && t.status !== "Done" && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleSubmitForReview(t)}
                                    disabled={
                                      t.assignee_id === null ||
                                      t.assignee_id === undefined
                                    }
                                  >
                                    Submit for review
                                  </Button>
                                )}
                                {t.status === "Under Review" && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => openReview(t)}
                                  >
                                    Review
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                      {phaseTasks.length === 0 && (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-muted-foreground text-sm">
                            No tasks in this phase yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
