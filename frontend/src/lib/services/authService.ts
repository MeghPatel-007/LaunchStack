import type { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { apiClient } from '@/lib/api/apiClient'
import type {
  AuthFormState,
  AuthResponse,
  CurrentUser,
  LoginInput,
  LogoutResponse,
  SignupInput,
  UpdateProfileInput,
  UpdateProfileResponse,
} from '@/types/auth'

type Router = ReturnType<typeof useRouter>

export const handleLogin = async (
  e: React.FormEvent<HTMLFormElement>,
  router: Router,
) => {
  e.preventDefault()
  const formData = new FormData(e.currentTarget)
  const credentials: LoginInput = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }
  try {
    const result = await apiClient<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    })
    if (!result.userId) {
      toast.error('Login failed', { description: result.msg ?? 'No user id returned' })
      return
    }
    toast.success('Logged in', { description: result.msg ?? 'Welcome back' })
    router.push(`/dashboard/${result.userId}`)
  } catch (err) {
    toast.error('Login failed', { description: err instanceof Error ? err.message : 'Unexpected error' })
  }
}

export const handleSignup = async (
  e: React.FormEvent<HTMLFormElement>,
  router: Router,
  { setIsSubmitting, setPasswordMismatch }: AuthFormState,
) => {
  e.preventDefault()
  const formData = new FormData(e.currentTarget)
  const password = formData.get('password') as string
  const confirmPassword = formData.get('confirmPassword') as string

  if (password !== confirmPassword) {
    setPasswordMismatch(true)
    return
  }

  const input: SignupInput = {
    username: (formData.get('username') as string).trim(),
    email: (formData.get('email') as string).trim(),
    password,
  }

  setIsSubmitting(true)
  try {
    const result = await apiClient<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    if (!result.userId) {
      toast.error('Sign up failed', { description: result.msg ?? 'No user id returned' })
      return
    }
    toast.success('Account created', { description: result.msg ?? 'You can now sign in' })
    router.push('/auth/sign-in')
  } catch (err) {
    toast.error('Sign up failed', { description: err instanceof Error ? err.message : 'Unexpected error' })
  } finally {
    setIsSubmitting(false)
  }
}

export async function getCurrentUser(): Promise<CurrentUser> {
  return apiClient<CurrentUser>('/auth/me')
}

export async function updateCurrentUser(
  data: UpdateProfileInput,
): Promise<UpdateProfileResponse> {
  return apiClient<UpdateProfileResponse>('/auth/me', {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export const handleLogout = async (router: Router) => {
  try {
    const result = await apiClient<LogoutResponse>('/auth/logout', {
      method: 'POST',
    })
    toast.success('Logged out', { description: result.msg })
  } catch (err) {
    toast.error('Logout failed', { description: err instanceof Error ? err.message : 'Unexpected error' })
  } finally {
    router.push('/auth/sign-in')
  }
}
