let csrfToken = ''
let onUnauthorized: (() => void) | null = null

export function setCsrfToken(token: string) {
  csrfToken = token
}

export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn
}

export class ApiClientError extends Error {
  status: number
  code?: string
  fields?: Record<string, string>
  constructor(status: number, message: string, code?: string, fields?: Record<string, string>) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export async function api<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method || 'GET').toUpperCase()
  const headers: Record<string, string> = { ...(init.headers as Record<string, string> | undefined) }
  // Fastify rejects a JSON content type on a request with no body (DELETE, bodiless POST).
  if (init.body !== undefined && !(init.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json'
  }
  if (method !== 'GET' && method !== 'HEAD' && csrfToken) {
    headers['X-CSRF-Token'] = csrfToken
  }

  const res = await fetch(`/api/admin${path}`, { ...init, headers, credentials: 'include' })
  if (res.status === 204) return undefined as T

  const data = await res.json().catch(() => ({}))
  // Only a missing or expired session means "sign in again"; a wrong password is an ordinary error to show.
  if (res.status === 401 && data?.error?.code === 'unauthorized') {
    onUnauthorized?.()
    throw new ApiClientError(401, 'Session expired')
  }
  if (!res.ok) {
    throw new ApiClientError(res.status, data?.error?.message || `Error ${res.status}`, data?.error?.code, data?.error?.fields)
  }
  return data as T
}
