import { env } from '@/config/env'

type WebAppTarget = {
  source: 'configured' | 'local-dev'
  url: string
}

const localDevWebAppBaseUrl = 'http://127.0.0.1:3000'

export const getWebAppUrl = (
  path = '',
  options?: { allowDevFallback?: boolean }
): WebAppTarget | null => {
  const baseUrl =
    env.webAppBaseUrl ||
    (options?.allowDevFallback && __DEV__ ? localDevWebAppBaseUrl : '')

  if (!baseUrl) return null

  if (!path) {
    return {
      source: env.webAppBaseUrl ? 'configured' : 'local-dev',
      url: baseUrl,
    }
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return {
    source: env.webAppBaseUrl ? 'configured' : 'local-dev',
    url: `${baseUrl}${normalizedPath}`,
  }
}
