import { del, delVoid, get, patch, post, postVoid, request } from '@/api/client'
import { ApiEnvelope } from '@/types/api'
import {
  MobileAuthSessionPayload,
  MobileSessionSummary,
  PublicUser,
  RevokeMobileSessionResult,
  RevokeOtherMobileSessionsResult,
} from '@/types/domain'

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput extends LoginInput {
  display_name?: string
}

export interface UpdateProfileInput {
  display_name: string
}

export interface ChangePasswordInput {
  current_password: string
  new_password: string
}

export interface ResetPasswordInput {
  token: string
  password: string
}

export interface DeleteAccountInput {
  confirmation_text: string
  current_password?: string
  google_id_token?: string
}

export const loginWithGoogle = (
  idToken: string
): Promise<MobileAuthSessionPayload> =>
  post<MobileAuthSessionPayload, { id_token: string }>('/mobile-auth/google', {
    id_token: idToken,
  })

export const login = (input: LoginInput): Promise<MobileAuthSessionPayload> =>
  post<MobileAuthSessionPayload, LoginInput>('/mobile-auth/login', input)

export const register = (input: RegisterInput): Promise<MobileAuthSessionPayload> =>
  post<MobileAuthSessionPayload, RegisterInput>('/mobile-auth/register', input)

export const forgotPassword = async (email: string): Promise<ApiEnvelope<null>> =>
  request<null>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })

export const resetPassword = (input: ResetPasswordInput): Promise<void> =>
  postVoid<ResetPasswordInput>('/auth/reset-password', input)

export const getMobileMe = (): Promise<PublicUser> =>
  get<PublicUser>('/mobile-auth/me')

export const getMobileSessions = (): Promise<MobileSessionSummary[]> =>
  get<MobileSessionSummary[]>('/mobile-auth/sessions')

export const revokeMobileSessionById = (
  sessionId: string
): Promise<RevokeMobileSessionResult> =>
  del<RevokeMobileSessionResult>(`/mobile-auth/sessions/${sessionId}`)

export const revokeOtherMobileSessions = (): Promise<RevokeOtherMobileSessionsResult> =>
  post<RevokeOtherMobileSessionsResult, Record<string, never>>(
    '/mobile-auth/sessions/revoke-others',
    {}
  )

export const updateMobileProfile = (
  input: UpdateProfileInput
): Promise<PublicUser> =>
  patch<PublicUser, UpdateProfileInput>('/auth/me/profile', input)

export const changeMobilePassword = (
  input: ChangePasswordInput
): Promise<void> =>
  postVoid<ChangePasswordInput>('/auth/me/change-password', input)

export const deleteMobileAccount = (
  input: DeleteAccountInput
): Promise<void> =>
  delVoid<DeleteAccountInput>('/auth/me/account', input)

export const refreshMobileSession = (
  refreshToken: string
): Promise<MobileAuthSessionPayload> =>
  post<MobileAuthSessionPayload, { refresh_token: string }>('/mobile-auth/refresh', {
    refresh_token: refreshToken,
  })

export const logoutMobileSession = (refreshToken: string): Promise<void> =>
  postVoid<{ refresh_token: string }>('/mobile-auth/logout', {
    refresh_token: refreshToken,
  })
