import type { Context, MiddlewareHandler } from 'hono'
import { apiError } from './http'

const TRUSTED_CROSS_ORIGINS = new Set(['https://cxpl.pages.dev'])

export function getClientIp(c: Context): string {
  return (
    c.req.header('cf-connecting-ip') ??
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ??
    'unknown'
  )
}

function isLocalAddress(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1'
}

function isTrustedOrigin(origin: string, requestUrl: string) {
  const originUrl = new URL(origin)
  const targetUrl = new URL(requestUrl)
  const sameHost = originUrl.host === targetUrl.host
  const sameLocalHost =
    isLocalAddress(originUrl.hostname) && isLocalAddress(targetUrl.hostname)

  return sameHost || sameLocalHost || TRUSTED_CROSS_ORIGINS.has(originUrl.origin)
}

function shouldApplyCors(pathname: string) {
  return pathname.startsWith('/api/') || pathname.startsWith('/files/')
}

function setCorsHeaders(c: Context, origin: string) {
  c.res.headers.set('access-control-allow-origin', origin)
  c.res.headers.set('access-control-allow-credentials', 'true')
  c.res.headers.set('vary', 'Origin')
}

export function securityHeaders(): MiddlewareHandler {
  return async (c, next) => {
    await next()
    c.res.headers.set('x-content-type-options', 'nosniff')
    c.res.headers.set('x-frame-options', 'DENY')
    c.res.headers.set('referrer-policy', 'strict-origin-when-cross-origin')
    c.res.headers.set('x-xss-protection', '0')
    c.res.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()')
    c.res.headers.set('cross-origin-opener-policy', 'same-origin')
    c.res.headers.set(
      'cross-origin-resource-policy',
      shouldApplyCors(new URL(c.req.url).pathname) ? 'cross-origin' : 'same-origin',
    )
    if (c.req.path.startsWith('/api/')) {
      c.res.headers.set('cache-control', 'no-store')
    }
    const origin = c.req.header('origin')
    if (origin && shouldApplyCors(c.req.path) && isTrustedOrigin(origin, c.req.url)) {
      setCorsHeaders(c, origin)
    }
    if (new URL(c.req.url).protocol === 'https:') {
      c.res.headers.set('strict-transport-security', 'max-age=31536000; includeSubDomains')
    }
  }
}

export function corsGuard(): MiddlewareHandler {
  return async (c, next) => {
    const origin = c.req.header('origin')
    if (
      c.req.method.toUpperCase() === 'OPTIONS' &&
      origin &&
      shouldApplyCors(c.req.path) &&
      isTrustedOrigin(origin, c.req.url)
    ) {
      c.res = new Response(null, { status: 204 })
      setCorsHeaders(c, origin)
      c.res.headers.set(
        'access-control-allow-methods',
        'GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS',
      )
      c.res.headers.set(
        'access-control-allow-headers',
        c.req.header('access-control-request-headers') ?? 'Content-Type, Authorization',
      )
      c.res.headers.set('access-control-max-age', '86400')
      return
    }

    await next()
  }
}

export function originGuard(): MiddlewareHandler {
  return async (c, next) => {
    const method = c.req.method.toUpperCase()
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      await next()
      return
    }

    const origin = c.req.header('origin')
    if (!origin) {
      await next()
      return
    }

    if (!isTrustedOrigin(origin, c.req.url)) {
      c.res = apiError(c, 403, 'origin_not_allowed', 'Origin not allowed')
      return
    }

    await next()
  }
}

export async function assertRateLimit(
  c: Context,
  key: string,
  limit: number,
  windowSeconds: number,
) {
  const bucket = Math.floor(Date.now() / (windowSeconds * 1000))
  const rateKey = `ratelimit:${key}:${getClientIp(c)}:${bucket}`
  const current = Number((await c.env.APP_CACHE.get(rateKey)) ?? '0')

  if (current >= limit) {
    return apiError(c, 429, 'rate_limited', 'Too many requests. Please try again shortly.')
  }

  await c.env.APP_CACHE.put(rateKey, String(current + 1), {
    expirationTtl: windowSeconds + 10,
  })

  return null
}

interface FileValidationOptions {
  allowedExtensions?: string[]
  allowEmptyMime?: boolean
}

function normalizeExtension(fileName: string) {
  const normalized = fileName.trim().toLowerCase()
  const dotIndex = normalized.lastIndexOf('.')
  if (dotIndex < 0 || dotIndex === normalized.length - 1) {
    return ''
  }
  return normalized.slice(dotIndex + 1)
}

export function validateFileUpload(
  file: File,
  allowedTypes: string[],
  maxSizeBytes: number,
  options: FileValidationOptions = {},
): string | null {
  if (!file.name.trim()) {
    return 'File name is required'
  }

  if (file.name.length > 180 || /[\\/:*?"<>|]/.test(file.name)) {
    return 'File name contains unsupported characters'
  }

  if (file.size <= 0) {
    return 'Uploaded file is empty'
  }

  const normalizedType = file.type.trim().toLowerCase()
  if (
    !allowedTypes.includes(normalizedType) &&
    !(options.allowEmptyMime && normalizedType.length === 0)
  ) {
    return 'Unsupported file type'
  }

  if (file.size > maxSizeBytes) {
    return `File exceeds the ${Math.round(maxSizeBytes / 1024 / 1024)}MB limit`
  }

  if ((options.allowedExtensions?.length ?? 0) > 0) {
    const extension = normalizeExtension(file.name)
    const allowedExtensions = new Set(
      (options.allowedExtensions ?? []).map((item) => item.trim().toLowerCase()),
    )
    if (!extension || !allowedExtensions.has(extension)) {
      return 'Unsupported file extension'
    }
  }

  return null
}
