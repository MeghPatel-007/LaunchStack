"use client"

import * as React from "react"
import Link from "next/link"
import { useParams } from "next/navigation"

const SECTIONS: Array<{ title: string; body: string[] }> = [
  {
    title: "How LaunchStack is organized",
    body: [
      "A project is split into phases. Each phase contains tasks, and each task is assigned to one person.",
      "The owner creates phases with a deadline and at least one task. Members receive tasks under a phase and work on them.",
    ],
  },
  {
    title: "Task flow",
    body: [
      "A new task starts as Under Work. The assignee does the work, then submits it for review, which moves it to Under Review.",
      "The owner approves it to Done, or sends it back to Under Work with feedback explaining what to improve.",
      "An approved task counts toward its phase. When every task in a phase is Done, the phase is complete and project progress rises.",
    ],
  },
  {
    title: "Who can do what",
    body: [
      "Only the project owner can create or edit phases and tasks, add or remove members, and approve or reject reviews.",
      "Members can submit their own assigned tasks for review. They cannot create tasks or phases.",
      "The owner can transfer ownership to a member from the project Members page. If the owner leaves, another member is promoted automatically.",
    ],
  },
  {
    title: "Where things live",
    body: [
      "Phases: create phases, set deadlines, and mark a phase completed from the Phases tab.",
      "Tasks: create tasks under a phase, submit for review, and review your team's work from the Tasks tab.",
      "Members: add people by user ID and manage roles from the project Members tab. The workspace Members page groups everyone by project.",
      "Activity: a read only trail of recent changes across the workspace or within one project.",
    ],
  },
  {
    title: "Notifications",
    body: [
      "Sonner toasts confirm actions as they happen, such as creating a project, submitting a task, or completing a phase.",
      "Notification preferences live in Settings, under Notifications. Recent activity matching your preferences also appears there.",
    ],
  },
]

export function HelpClient() {
  const { id } = useParams<{ id: string }>()
  const base = `/dashboard/${id}`

  return (
    <div className="space-y-10 px-6 pt-4 pb-12 lg:px-8">
      <div>
        <h1 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
          Help
        </h1>
        <p className="text-muted-foreground mt-1.5 text-sm leading-[1.64]">
          How projects, phases, tasks, and reviews fit together.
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
          className="text-muted-foreground pb-2.5 text-[13px] font-medium tracking-wide uppercase hover:text-foreground"
        >
          Notifications
        </Link>
        <Link
          href={`${base}/help`}
          aria-current="page"
          className="text-cyan-edge -mb-px border-b border-dashed border-current pb-2.5 text-[13px] font-medium tracking-wide uppercase"
        >
          Help
        </Link>
      </nav>

      <div className="grid max-w-3xl gap-4">
        {SECTIONS.map((section) => (
          <section
            key={section.title}
            className="bg-card shadow-card rounded-[10px] border p-6"
          >
            <h2 className="text-base font-medium">{section.title}</h2>
            <div className="mt-2 space-y-2">
              {section.body.map((line) => (
                <p
                  key={line}
                  className="text-muted-foreground text-sm leading-[1.64]"
                >
                  {line}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
