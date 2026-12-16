import Link from "next/link"

export default function HomePage() {
  return (
    <main className="bg-background text-foreground flex min-h-screen flex-col items-center justify-center gap-6 px-6">
      <h1 className="text-2xl font-medium tracking-wide uppercase">
        LaunchStack
      </h1>
      <p className="text-muted-foreground max-w-md text-center text-sm">
        Project workspace. Sign in to continue.
      </p>
      <Link
        href="/auth/sign-in"
        className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-full px-5 py-2 text-xs font-medium tracking-wide uppercase"
      >
        Sign in
      </Link>
    </main>
  )
}
