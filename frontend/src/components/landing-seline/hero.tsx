import Link from "next/link"
import { Play } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ProgressBar } from "@/components/seline/progress-bar"
import { StatusBadge } from "@/components/seline/status-badge"

function Mascot() {
  return (
    <svg
      viewBox="0 0 64 72"
      className="text-foreground h-16 w-14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden
      style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.25))" }}
    >
      <path d="M32 4 C16 4 8 18 8 34 L8 68 L56 68 L56 34 C56 18 48 4 32 4 Z" />
      <circle cx="32" cy="34" r="11" />
      <circle cx="28" cy="33" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="36" cy="33" r="1.6" fill="currentColor" stroke="none" />
      <path d="M28 42 Q32 45 36 42" />
    </svg>
  )
}

function DashboardMock() {
  return (
    <div className="grid grid-cols-[150px_1fr] overflow-hidden rounded-[10px] border text-left">
      <div className="bg-muted/60 border-r p-4">
        <p className="text-sm font-medium">LaunchStack</p>
        <p className="text-muted-foreground mt-4 text-[13px] font-medium">
          Dashboard
        </p>
        <p className="text-muted-foreground mt-2.5 text-[13px]">Projects</p>
        <p className="text-muted-foreground mt-2.5 text-[13px]">Tasks</p>
        <p className="text-muted-foreground mt-2.5 text-[13px]">Members</p>
        <p className="text-muted-foreground mt-2.5 text-[13px]">Activity</p>
      </div>
      <div className="p-5">
        <p className="font-display text-xl">Dashboard</p>
        <p className="text-muted-foreground mt-1 text-xs tracking-wide uppercase">
          128 tasks · 84 completed
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-[10px] border p-3">
            <p className="font-display text-xl">128</p>
            <p className="text-muted-foreground mt-0.5 text-[11px] uppercase">
              Total
            </p>
          </div>
          <div className="rounded-[10px] border p-3">
            <p className="font-display text-xl">84</p>
            <p className="text-muted-foreground mt-0.5 text-[11px] uppercase">
              Done
            </p>
          </div>
        </div>
        <ProgressBar pct={68} className="mt-5" />
        <p className="text-muted-foreground mt-2 text-[11px] uppercase">
          Build phase — 68%
        </p>
        <div className="mt-4 flex items-center justify-between border-t border-dashed pt-3">
          <p className="text-sm font-medium">Design review</p>
          <StatusBadge kind="progress" label="In progress" />
        </div>
      </div>
    </div>
  )
}

export function HeroSection() {
  return (
    <section id="top" className="relative">
      <div className="mx-auto w-full max-w-[1200px] px-6 pt-20">
        <h1 className="font-display max-w-3xl text-[52px] leading-[1.12] font-normal tracking-[-1.09px]">
          Project work,{" "}
          <span className="text-cyan-edge bg-sky-wash rounded px-1.5">
            simple &amp; actionable
          </span>
          .
        </h1>
        <p className="text-muted-foreground mt-6 max-w-xl text-base leading-[1.69]">
          LaunchStack organizes projects into named phases, owned tasks,
          members and a transactional activity trail — computed from real
          data, not declared.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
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
        <p className="text-muted-foreground mt-4 text-sm leading-[1.64]">
          Self-hosted with Docker. PostgreSQL inside.
        </p>

        <div className="relative mt-16">
          <div className="bg-card shadow-preview rounded-2xl border p-2">
            <div className="[filter:grayscale(1)_contrast(0.94)]">
              <DashboardMock />
            </div>
          </div>
          <div className="absolute -top-10 -right-2 hidden lg:block" aria-hidden>
            <Mascot />
          </div>
          <a
            href="#how"
            aria-label="Watch the workflow"
            className="bg-card shadow-card absolute right-6 -bottom-8 hidden items-center gap-3 rounded-[10px] border p-4 lg:flex"
          >
            <span className="bg-primary text-primary-foreground flex size-9 items-center justify-center rounded-full">
              <Play className="size-4 fill-current" />
            </span>
            <span className="text-xs font-medium tracking-wide uppercase">
              Watch the workflow
            </span>
          </a>
        </div>
      </div>
    </section>
  )
}
