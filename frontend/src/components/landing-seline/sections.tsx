import Link from "next/link"

import { Mascot } from "@/components/seline/mascot"
import { Button } from "@/components/ui/button"

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
      {children}
    </p>
  )
}

const PROBLEMS = [
  {
    label: "Status is scattered",
    body: "Progress is whatever the last message said. Standups become archaeology — digging for what changed since Monday.",
  },
  {
    label: "No one owns it",
    body: "Tasks float between members until someone volunteers. Unowned work is unfinished work wearing a disguise.",
  },
  {
    label: "Deadlines invisible",
    body: "Overdue work surfaces at the deadline, not before. By then the phase slip is already scheduled.",
  },
]

const PARTS = [
  ["Phases", "Named phases, three states, enforced timestamps"],
  ["Tasks", "Lifecycle validated server-side, authorization gated"],
  ["Members", "Owners lead, members contribute — roles enforced"],
  ["Activity", "Transactional audit trail, paginated history"],
] as const

const STEPS = [
  [
    "01",
    "Create the project",
    "Name it, describe it, add your team. Roles are explicit from minute one — owner leads, members contribute.",
  ],
  [
    "02",
    "Plan in phases",
    "Break the work into discovery, build and launch. Each phase carries one status everyone can read.",
  ],
  [
    "03",
    "Ship with proof",
    "Dashboard numbers are derived from real rows — totals, overdue and phase progress you can defend.",
  ],
] as const

const AUDIENCE = [
  [
    "Students",
    "Final-year projects, hackathons and portfolios — structure without enterprise bloat.",
  ],
  [
    "Small teams",
    "Two to twenty people who plan in phases and hate status meetings.",
  ],
  [
    "Indie builders",
    "Solo launches with a paper trail — every decision recorded as it happens.",
  ],
] as const

const EVIDENCE = [
  {
    label: "Task API",
    title: "Lifecycle, enforced",
    body: "Backlog to Done with a reopen path. Invalid transitions are rejected with deliberate errors, and authorization gates create, assign, move and delete.",
    meta: "POST/GET /projects/:id/tasks",
  },
  {
    label: "Activity API",
    title: "Audit trail, transactional",
    body: "Project created, member added, task created, assigned and status-changed, phase changed — each written in the same transaction as the action it records.",
    meta: "GET /activities · paginated",
  },
  {
    label: "Tests",
    title: "Suite in the repo",
    body: "152 backend test cases on node:test + supertest against PostgreSQL — auth, task lifecycle, authorization and activity coverage.",
    meta: "CI: Postgres 16",
  },
] as const

const FAQS = [
  [
    "Is LaunchStack free for students?",
    "It is self-hosted software — you run the Express API and PostgreSQL yourself (Docker included). There is no billing system to pay into.",
  ],
  [
    "How is this different from a kanban board?",
    "Phases carry enforced status rules, and every tracked change writes an activity record in the same transaction. The board is the audit trail, not a picture of it.",
  ],
  [
    "Can I import an existing project?",
    "Projects are created via the API with members and phases; there is no importer today. Members and phases can be added as you go.",
  ],
  [
    "What happens to my data if I cancel?",
    "Your data stays in your PostgreSQL — export by querying the API. Nothing here phones home.",
  ],
] as const

export function ProblemSection() {
  return (
    <section id="problem" className="relative mx-auto w-full max-w-[1200px] px-6 pt-32">
      <div className="absolute top-24 right-6 hidden lg:block" aria-hidden>
        <Mascot className="text-foreground h-12 w-10 opacity-70" />
      </div>
      <Eyebrow>The problem</Eyebrow>
      <h2 className="font-display mt-4 max-w-2xl text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
        Good projects fail in the gaps.
      </h2>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {PROBLEMS.map((p) => (
          <div
            key={p.label}
            className="bg-card shadow-card rounded-[10px] border p-6"
          >
            <h3 className="text-lg font-medium">{p.label}</h3>
            <p className="text-muted-foreground mt-2 text-sm leading-[1.64]">
              {p.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}

export function SolutionSection() {
  return (
    <section id="solution" className="mx-auto w-full max-w-[1200px] px-6 pt-32">
      <Eyebrow>The solution</Eyebrow>
      <h2 className="font-display mt-4 max-w-2xl text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
        One workspace, four honest parts.
      </h2>
      <div className="mt-10">
        {PARTS.map((part) => (
          <div
            key={part[0]}
            className="border-border grid grid-cols-[140px_1fr] items-baseline gap-6 border-b border-dashed py-5 last:border-0"
          >
            <span className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
              {part[0]}
            </span>
            <span className="font-display text-xl">{part[1]}</span>
          </div>
        ))}
      </div>

      <div id="how" className="mt-20">
        <Eyebrow>How it works</Eyebrow>
        <h2 className="font-display mt-4 text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
          From first brief to shipped launch.
        </h2>
        <div className="mt-10 grid gap-10 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s[0]}>
              <p className="text-cyan-edge font-display text-xl">{s[0]}</p>
              <h3 className="mt-3 text-base font-medium">{s[1]}</h3>
              <p className="text-muted-foreground mt-2 text-sm leading-[1.64]">
                {s[2]}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function AudienceBand() {
  return (
    <section className="mx-auto w-full max-w-[1200px] px-6 pt-32">
      <div className="bg-soot text-[#fafaf9] shadow-card rounded-2xl p-8 lg:p-12">
        <p className="text-[11px] font-medium tracking-wide uppercase opacity-60">
          Who it&apos;s for
        </p>
        <h2 className="font-display mt-4 max-w-3xl text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
          Built for the people who actually ship coursework and side
          projects.
        </h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {AUDIENCE.map((a) => (
            <div key={a[0]}>
              <h3 className="text-sm font-medium">{a[0]}</h3>
              <p className="mt-2 text-sm leading-[1.64] opacity-75">{a[1]}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function EvidenceSection() {
  return (
    <section id="evidence" className="relative mx-auto w-full max-w-[1200px] px-6 pt-32">
      <div className="absolute top-24 right-6 hidden lg:block" aria-hidden>
        <Mascot className="text-foreground h-12 w-10 opacity-70" />
      </div>
      <Eyebrow>The evidence</Eyebrow>
      <h2 className="font-display mt-4 text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
        Built, tested, and in this repo.
      </h2>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {EVIDENCE.map((e) => (
          <div
            key={e.label}
            className="bg-card shadow-card flex flex-col rounded-[10px] border p-6"
          >
            <p className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
              {e.label}
            </p>
            <h3 className="font-display mt-3 text-xl font-normal">{e.title}</h3>
            <p className="text-muted-foreground mt-2 flex-1 text-sm leading-[1.64]">
              {e.body}
            </p>
            <p className="text-muted-foreground/70 mt-6 font-mono text-[11px] uppercase">
              {e.meta}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}

export function FaqSection() {
  return (
    <section id="faq" className="mx-auto w-full max-w-[1200px] px-6 pt-32">
      <Eyebrow>Questions</Eyebrow>
      <h2 className="font-display mt-4 text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
        Straight answers.
      </h2>
      <div className="mt-10 max-w-3xl">
        {FAQS.map((f) => (
          <div
            key={f[0]}
            className="border-border border-b border-dashed py-6 first:pt-0 last:border-0"
          >
            <h3 className="text-base font-medium">{f[0]}</h3>
            <p className="text-muted-foreground mt-2 text-sm leading-[1.64]">
              {f[1]}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}

export function CtaSection() {
  return (
    <section className="mx-auto w-full max-w-[1200px] px-6 pt-32 pb-24">
      <h2 className="font-display text-[32px] leading-[1.25] font-normal tracking-[-0.8px]">
        Start your next launch.
      </h2>
      <p className="text-muted-foreground mt-4 max-w-xl text-base leading-[1.69]">
        One workspace for phases, tasks, members and activity — proved in
        the repo, not promised in copy.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button
          nativeButton={false}
          className="shadow-btn rounded-full px-4"
          render={<Link href="/auth/sign-up" />}
        >
          Start a project
        </Button>
        <Button
          variant="outline"
          nativeButton={false}
          className="rounded-full px-4"
          render={<Link href="#how" />}
        >
          See the workflow
        </Button>
      </div>
    </section>
  )
}
