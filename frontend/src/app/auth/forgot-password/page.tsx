import { ArrowLeft } from 'lucide-react'
import { ForgotPasswordForm } from "@/app/auth/forgot-password/components/forgot-password-form"
import { Logo } from "@/components/logo"
import Link from "next/link"

export default function ForgotPassword2Page() {
  return (
    <div className="grid min-h-svh">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex justify-center gap-2 md:justify-start">
          <Link href="/" className="flex items-center gap-2 font-medium">
            <ArrowLeft className="size-4" />
            <div className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-md">
              <Logo size={24} />
            </div>
            LaunchStack
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-md">
            <ForgotPasswordForm />
          </div>
        </div>
      </div>
    </div>
  )
}
