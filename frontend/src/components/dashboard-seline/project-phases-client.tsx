"use client"

import * as React from "react"

import { ProgressBar } from "@/components/seline/progress-bar"
import { StatusBadge, type StatusKind } from "@/components/seline/status-badge"
import { phaseServices } from "@/lib/services/projectPhaseService"
import type { Phase, PhaseStatus } from "@/types/phase"

function phaseBadge(status: PhaseStatus): { kind: StatusKind; label: string } {
  if (status === "COMPLETED") return { kind: "done", label: "Completed" }
  if (status === "IN_PROGRESS") return { kind: "progress", label: "In progress" }
  return { kind: "pending", label: "Planned" }
}

function phasePct(status: PhaseStatus): number {
  if (status === "COMPLETED") return 100
  if (status === "IN_PROGRESS") return 60
  return 0
}

function formatRange(start: string | null, finish: string | null): string {
  const fmt = (iso: string) =>
    new Date(iso)
      .toLocaleDateString("en-US", { month: "short", day: "2-digit" })
      .toUpperCase()
  if (start && finish) return `${fmt(start)} — ${fmt(finish)}`
  if (start) return `Started ${fmt(start)}`
  return "Not started"
}

export function ProjectPhasesClient({ projectId }: { projectId: number }) {
  const [phases, setPhases] = React.useState<Phase[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const list = await phaseServices.getAll(projectId)
        if (!cancelled) {
          setPhases([...list].sort((a, b) => a.position - b.position))
        }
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
          Phases
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
          The larger stages of this project and how far each one has come.
        </p>
      </div>

      <section className="bg-card shadow-card rounded-[10px] border p-5">
        <div className="flex flex-col">
          {phases.map((phase) => {
            const b = phaseBadge(phase.status)
            const pct = phasePct(phase.status)
            return (
              <div
                key={phase.phase_id}
                className="border-border border-b border-dashed py-4 first:pt-0 last:border-0"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm font-medium">{phase.name}</p>
                  <StatusBadge kind={b.kind} label={b.label} />
                </div>
                {phase.description ? (
                  <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
                    {phase.description}
                  </p>
                ) : null}
                <ProgressBar pct={pct} className="mt-3" />
                <p className="text-muted-foreground mt-2 text-xs uppercase">
                  {formatRange(phase.start_time, phase.finished_time)}
                </p>
              </div>
            )
          })}
          {phases.length === 0 ? (
            <p className="text-muted-foreground py-4 text-sm">No phases yet.</p>
          ) : null}
        </div>
      </section>
    </div>
  )
}
