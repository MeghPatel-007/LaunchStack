import Link from "next/link"
import { Play } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Mascot } from "@/components/seline/mascot"

function DashboardPreview() {
  return (
    <div className="grid grid-cols-[150px_1fr] overflow-hidden rounded-[16px] border p-2 text-left">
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
      <div className="p-4">
        <p className="font-display text-xl">Dashboard</p>
        <p className="text-muted-foreground mt-1 text-xs tracking-wide uppercase">
          4 projects · 22 tasks · 14 completed
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-[10px] border p-3">
            <p className="font-display text-xl">22</p>
            <p className="text-muted-foreground mt-0.5 text-[11px] uppercase">
              Total tasks
            </p>
          </div>
          <div className="rounded-[10px] border p-3">
            <p className="font-display text-xl">14</p>
            <p className="text-muted-foreground mt-0.5 text-[11px] uppercase">
              Completed
            </p>
          </div>
        </div>
        <div className="mt-5">
          <p className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase mb-1">
            Build phase
          </p>
          <div className="h-2 w-full bg-stone-muted rounded-full overflow-hidden">
            <div className="h-full bg-cyan-signal" style={{ width: "68%" }} />
          </div>
          <p className="text-muted-foreground mt-1 text-[11px] uppercase">
            68% complete
          </p>
        </div>
      </div>
    </div>
  )
}

export function HeroSection() {
  return (
    <section id="top" className="relative">
      <div className="mx-auto w-full max-w-[1200px] px-6 pt-24">
        <h1 className="font-display max-w-3xl text-[52px] leading-[1.12] font-normal tracking-[-1.09px]">
          Project work,{" "}
          <span className="text-cyan-edge bg-sky-wash rounded px-1.5">
            simple &amp; actionable
          </span>
          .
        </h1>
        <p className="text-muted-foreground mt-6 max-w-xl text-base leading-[1.69]">
          LaunchStack organizes projects into named phases, owned tasks,
          members and a transactional activity trail: computed from real
          data, not declared.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button
            nativeButton={false}
            className="shadow-btn rounded-full px-4 py-2"
            render={<Link href="/auth/sign-up" />}
          >
            Start a project
          </Button>
          <Button
            variant="outline"
            nativeButton={false}
            className="rounded-full px-4 py-2"
            render={<Link href="#how" />}
          >
            See the workflow
          </Button>
        </div>
        <p className="text-muted-foreground mt-4 text-sm leading-[1.64]">
          Self-hosted with Docker. PostgreSQL inside.
        </p>

        <div className="relative mt-24">
          <div className="bg-card shadow-preview rounded-[16px] border p-2">
            <div className="[filter:grayscale(1)_contrast(0.94)] p-1">
              <DashboardPreview />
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
