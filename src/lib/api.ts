import type { ApiResult } from '@shared/index'

const PAGES_WORKER_ORIGIN = 'https://cx-public-library.ronybd.workers.dev'

function resolveBaseOrigin() {
  if (typeof window === 'undefined') {
    return ''
  }

  return window.location.host === 'cxpl.pages.dev'
    ? PAGES_WORKER_ORIGIN
    : window.location.origin
}

function resolveUrl(input: string) {
  if (/^https?:\/\//i.test(input)) {
    return input
  }

  const baseOrigin = resolveBaseOrigin()
  return `${baseOrigin}${input.startsWith('/') ? input : `/${input}`}`
}

export class ApiError extends Error {
  status: number
  code: string
  details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

export async function apiRequest<T>(
  input: string,
  init: RequestInit = {},
): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData
  const response = await fetch(resolveUrl(input), {
    credentials: 'include',
    ...init,
    headers: {
      Accept: 'application/json',
      ...(!isFormData && init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  })

  const isJson = response.headers.get('content-type')?.includes('application/json')
  const payload = isJson ? ((await response.json()) as ApiResult<T>) : null

  if (!response.ok || !payload?.ok) {
    throw new ApiError(
      response.status,
      payload?.error?.code ?? 'request_failed',
      payload?.error?.message ?? 'Request failed',
      payload?.error?.details,
    )
  }

  return payload.data as T
}

export function apiPost<T>(input: string, body: unknown) {
  return apiRequest<T>(input, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function apiForm<T>(input: string, body: FormData, init: RequestInit = {}) {
  return apiRequest<T>(input, {
    method: 'POST',
    ...init,
    body,
  })
}

export function apiPut<T>(input: string, body: unknown) {
  return apiRequest<T>(input, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

export function apiPatch<T>(input: string, body: unknown) {
  return apiRequest<T>(input, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export function apiDelete<T>(input: string) {
  return apiRequest<T>(input, {
    method: 'DELETE',
  })
}

export function mediaUrl(key?: string | null) {
  return key ? resolveUrl(`/files/${encodeURIComponent(key)}`) : null
}

export function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'অপ্রত্যাশিত সমস্যা হয়েছে।'
}
