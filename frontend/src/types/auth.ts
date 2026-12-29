export type LoginInput = {
  email: string
  password: string
}

export type SignupInput = {
  username: string
  email: string
  password: string
}

export type AuthResponse = {
  msg: string
  userId: number
}

export type LogoutResponse = {
  msg: string
}

export type CurrentUser = {
  userId: number
  username: string
  email: string
  created_at: string
}

export type UpdateProfileInput = {
  username: string
  email: string
}

export type UpdateProfileResponse = CurrentUser & { msg: string }

export type AuthFormState = {
  setIsSubmitting: (value: boolean) => void
  setPasswordMismatch: (value: boolean) => void
}
