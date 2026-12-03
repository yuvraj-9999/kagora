import { apiClient } from '@/lib/axios'
import type {
  AuthApiResponse,
  AuthMessageResponse,
  AuthUser,
  ForgotPasswordPayload,
  LoginPayload,
  LoginResponseData,
  RefreshAccessTokenData,
  RegisterPayload,
  ResendVerificationPayload,
  ResetPasswordPayload,
  VerifyEmailPayload,
} from '@/features/auth/types/auth.types'

export async function registerRequest(
  payload: RegisterPayload,
): Promise<AuthApiResponse<AuthUser>> {
  const response = await apiClient.post<AuthApiResponse<AuthUser>>(
    '/auth/register',
    payload,
    {
      requiresAuth: false,
      skipAuthRefresh: true,
    },
  )
  return response.data
}

export async function loginRequest(
  payload: LoginPayload,
): Promise<AuthApiResponse<LoginResponseData>> {
  const response = await apiClient.post<AuthApiResponse<LoginResponseData>>(
    '/auth/login',
    payload,
    {
      requiresAuth: false,
      skipAuthRefresh: true,
    },
  )
  return response.data
}

export async function verifyEmailRequest(
  payload: VerifyEmailPayload,
): Promise<AuthMessageResponse> {
  const response = await apiClient.post<AuthMessageResponse>(
    '/auth/verify-email',
    payload,
    {
      requiresAuth: false,
      skipAuthRefresh: true,
    },
  )
  return response.data
}

export async function resendVerificationRequest(
  payload: ResendVerificationPayload,
): Promise<AuthMessageResponse> {
  const response = await apiClient.post<AuthMessageResponse>(
    '/auth/resend-verification',
    payload,
    {
      requiresAuth: false,
      skipAuthRefresh: true,
    },
  )
  return response.data
}

export async function forgotPasswordRequest(
  payload: ForgotPasswordPayload,
): Promise<AuthMessageResponse> {
  const response = await apiClient.post<AuthMessageResponse>(
    '/auth/forgot-password',
    payload,
    {
      requiresAuth: false,
      skipAuthRefresh: true,
    },
  )
  return response.data
}

export async function resetPasswordRequest(
  payload: ResetPasswordPayload,
): Promise<AuthMessageResponse> {
  const response = await apiClient.post<AuthMessageResponse>(
    '/auth/reset-password',
    payload,
    {
      requiresAuth: false,
      skipAuthRefresh: true,
    },
  )
  return response.data
}

export async function refreshAccessToken(): Promise<RefreshAccessTokenData> {
  const response = await apiClient.post<AuthApiResponse<RefreshAccessTokenData>>(
    '/auth/refresh',
    undefined,
    {
      requiresAuth: false,
      skipAuthRefresh: true,
    },
  )
  return response.data.data
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await apiClient.get<AuthApiResponse<AuthUser>>('/users/me', {
    requiresAuth: true,
  })
  return response.data.data
}

export async function logoutRequest(): Promise<AuthMessageResponse> {
  const response = await apiClient.post<AuthMessageResponse>(
    '/auth/logout',
    undefined,
    {
      requiresAuth: true,
    },
  )
  return response.data
}
