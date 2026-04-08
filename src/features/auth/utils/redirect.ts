export const getPostAuthRedirect = (
  redirectTo: string | string[] | undefined,
  fallback = '/assistant'
): string => {
  const raw = Array.isArray(redirectTo) ? redirectTo[0] : redirectTo

  if (!raw || typeof raw !== 'string') return fallback
  if (!raw.startsWith('/')) return fallback
  if (raw.startsWith('/login') || raw.startsWith('/register')) return fallback

  return raw
}
