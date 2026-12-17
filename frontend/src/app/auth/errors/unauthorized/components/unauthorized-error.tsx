"use client"

import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

export function UnauthorizedError() {
  const router = useRouter()

  return (
    <div className="mx-auto flex min-h-dvh flex-col items-center justify-center gap-8 p-8 md:gap-12 md:p-16">
      <div className="text-center">
        <h1 className="mb-4 font-display text-3xl font-normal tracking-tight">401</h1>
        <h2 className="mb-3 font-display text-2xl font-normal tracking-tight">Unauthorized</h2>
        <p>
          You don&apos;t have permission to access this resource. Please sign in
          or contact your administrator.
        </p>
        <div className="mt-6 flex items-center justify-center gap-4 md:mt-8">
          <Button
            className="cursor-pointer"
            onClick={() => router.push("/")}
          >
            Go Back Home
          </Button>
          <Button
            variant="outline"
            className="flex cursor-pointer items-center gap-1"
            onClick={() => router.push("#")}
          >
            Contact Us
          </Button>
        </div>
      </div>
    </div>
  )
}
