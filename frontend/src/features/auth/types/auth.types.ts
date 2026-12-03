export type UserRole = 'user' | 'admin'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
  avatar?: string | null
}

export type AuthStatus = 'checking' | 'authenticated' | 'anonymous' | 'unavailable'

export interface AuthApiResponse<T> {
  success: boolean
  message: string
  data: T
}

export interface AuthMessageResponse {
  success: boolean
  message: string
}

export interface RefreshAccessTokenData {
  accessToken: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface LoginResponseData {
  user: AuthUser
  accessToken: string
}

export interface VerifyEmailPayload {
  verificationToken: string
}

export interface ResendVerificationPayload {
  email: string
}

export interface ForgotPasswordPayload {
  email: string
}

export interface ResetPasswordPayload {
  resetToken: string
  newPassword: string
}
