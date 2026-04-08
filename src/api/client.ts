import { env } from '@/config/env'
import { appQueryClient } from '@/providers/query-client'
import { useAuthStore } from '@/store/auth-store'
import { ApiEnvelope, ApiError } from '@/types/api'
import { MobileAuthSessionPayload } from '@/types/domain'

type Primitive = string | number | boolean | null | undefined
type ExtendedRequestInit = RequestInit & {
  skipAuth?: boolean
  skipRefresh?: boolean
  timeoutMs?: number
}

const defaultTimeoutMs = 10_000

const toQueryString = (params?: Record<string, Primitive>): string => {
  if (!params) return ''

  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value == null || value === '') return
    searchParams.set(key, String(value))
  })

  const queryString = searchParams.toString()
  return queryString ? `?${queryString}` : ''
}

export const apiBaseUrl = `${env.apiBaseUrl.replace(/\/$/, '')}/api/v1`

let refreshPromise: Promise<boolean> | null = null

const invalidateSession = async () => {
  await useAuthStore.getState().clearSession()
  appQueryClient.clear()
}

const buildHeaders = (
  initHeaders?: HeadersInit,
  accessToken?: string | null
): HeadersInit => ({
  Accept: 'application/json',
  'Content-Type': 'application/json',
  ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
  ...(initHeaders ?? {}),
})

const fetchWithTimeout = async (
  input: string,
  init?: RequestInit,
  timeoutMs = defaultTimeoutMs
) => {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs)

  try {
    return await fetch(input, {
      ...init,
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(
        'Request timed out. Check your connection and try again.',
        408
      )
    }

    throw new ApiError(
      'Could not reach Decide right now. Check your connection and try again.',
      503,
      error instanceof Error ? error.message : error
    )
  } finally {
    clearTimeout(timeoutId)
  }
}

const isUnauthenticatedAuthRoute = (path: string) =>
  [
    '/mobile-auth/login',
    '/mobile-auth/register',
    '/mobile-auth/google',
    '/mobile-auth/refresh',
    '/mobile-auth/logout',
  ].includes(path)

const readEnvelope = async <T>(response: Response): Promise<ApiEnvelope<T>> => {
  const rawBody = await response.text()

  if (!rawBody.trim()) {
    return {
      success: response.ok,
      message: response.ok ? 'Success' : 'Request failed',
      data: null,
    }
  }

  try {
    return JSON.parse(rawBody) as ApiEnvelope<T>
  } catch {
    throw new ApiError(
      response.ok ? 'Invalid server response' : rawBody,
      response.status,
      rawBody
    )
  }
}

const refreshSessionIfNeeded = async (): Promise<boolean> => {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    const { refreshToken } = useAuthStore.getState()

    if (!refreshToken) return false

    try {
      const response = await fetchWithTimeout(`${apiBaseUrl}/mobile-auth/refresh`, {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ refresh_token: refreshToken }),
      })

      const payload = await readEnvelope<MobileAuthSessionPayload>(response)

      if (!response.ok || !payload.success || !payload.data) {
        await invalidateSession()
        return false
      }

      await useAuthStore.getState().setSession({
        user: payload.data.user,
        accessToken: payload.data.access_token,
        refreshToken: payload.data.refresh_token,
      })

      return true
    } catch {
      return false
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

export const request = async <T>(
  path: string,
  init?: ExtendedRequestInit
): Promise<ApiEnvelope<T>> => {
  const { accessToken } = useAuthStore.getState()
  const shouldAttachAuth = !init?.skipAuth && !isUnauthenticatedAuthRoute(path)

  const response = await fetchWithTimeout(`${apiBaseUrl}${path}`, {
    ...init,
    headers: buildHeaders(init?.headers, shouldAttachAuth ? accessToken : null),
  }, init?.timeoutMs)

  if (response.status === 401 && !init?.skipRefresh && !isUnauthenticatedAuthRoute(path)) {
    const refreshed = await refreshSessionIfNeeded()

    if (refreshed) {
      return request<T>(path, {
        ...init,
        skipRefresh: true,
      })
    }
  }

  const payload = await readEnvelope<T>(response)

  if (!response.ok || !payload.success) {
    const firstFieldError = payload.errors
      ? Object.values(payload.errors).find((value) => Boolean(value?.trim?.()))
      : null

    throw new ApiError(
      firstFieldError || payload.message || 'Request failed',
      response.status,
      payload
    )
  }

  return payload
}

export const requestData = async <T>(
  path: string,
  init?: RequestInit
): Promise<T> => {
  const payload = await request<T>(path, init)

  if (payload.data == null) {
    throw new ApiError(payload.message || 'Response contained no data', 500, payload)
  }

  return payload.data
}

export const requestVoid = async (
  path: string,
  init?: RequestInit
): Promise<void> => {
  await request<null>(path, init)
}

export const get = <T>(path: string, params?: Record<string, Primitive>): Promise<T> =>
  requestData<T>(`${path}${toQueryString(params)}`)

export const post = <T, TBody extends object>(
  path: string,
  body: TBody
): Promise<T> =>
  requestData<T>(path, {
    method: 'POST',
    body: JSON.stringify(body),
  })

export const patch = <T, TBody extends object>(
  path: string,
  body: TBody
): Promise<T> =>
  requestData<T>(path, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })

export const del = <T, TBody extends object | undefined = undefined>(
  path: string,
  body?: TBody
): Promise<T> =>
  requestData<T>(path, {
    method: 'DELETE',
    ...(body == null ? {} : { body: JSON.stringify(body) }),
  })

export const postVoid = <TBody extends object>(
  path: string,
  body: TBody
): Promise<void> =>
  requestVoid(path, {
    method: 'POST',
    body: JSON.stringify(body),
  })

export const patchVoid = <TBody extends object>(
  path: string,
  body: TBody
): Promise<void> =>
  requestVoid(path, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })

export const delVoid = <TBody extends object | undefined = undefined>(
  path: string,
  body?: TBody
): Promise<void> =>
  requestVoid(path, {
    method: 'DELETE',
    ...(body == null ? {} : { body: JSON.stringify(body) }),
  })
