import { Buffer } from 'node:buffer'
import { dhakaNow } from '@shared/utils'
import type { AppBindings } from '../types'
import { dbAll, dbFirst, dbRun } from './db'
import { apiError } from './http'

const STORAGE_CHUNK_BYTES = 900_000
const STORAGE_CACHE_LIMIT_BYTES = 8 * 1024 * 1024
const STORAGE_CACHE_TTL_SECONDS = 60 * 60 * 24

interface StoredFileRow {
  id: string
  fileName: string
  contentType: string
  byteSize: number
  sha256Hex: string | null
}

interface StoredFileChunkRow {
  chunkIndex: number
  body: unknown
}

interface CachedStoredFile {
  fileName: string
  contentType: string
  byteSize: number
  sha256Hex: string | null
  bytesBase64: string
}

function sanitizeFilename(value: string): string {
  return value.replace(/[^a-zA-Z0-9.-]/g, '-').toLowerCase()
}

function getExtension(fileName: string, fallback = 'bin'): string {
  const segments = fileName.split('.')
  return segments.length > 1 ? sanitizeFilename(segments.at(-1) ?? fallback) : fallback
}

export function buildR2Key(
  kind: 'branding' | 'covers' | 'members' | 'scans' | 'receipts' | 'exports' | 'reports',
  fileName: string,
): string {
  const dateFolder = new Date().toISOString().slice(0, 10)
  const extension = getExtension(fileName)
  return `${kind}/${dateFolder}/${crypto.randomUUID()}.${extension}`
}

function storageCacheKey(key: string) {
  return `managed-file:v1:${key}`
}

function bytesToBase64(bytes: Uint8Array) {
  return Buffer.from(bytes).toString('base64')
}

function base64ToBytes(value: string) {
  return new Uint8Array(Buffer.from(value, 'base64'))
}

function coerceBytes(value: unknown): Uint8Array {
  if (value instanceof Uint8Array) {
    return value
  }

  if (value instanceof ArrayBuffer) {
    return new Uint8Array(value)
  }

  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
  }

  if (
    value &&
    typeof value === 'object' &&
    'type' in value &&
    (value as { type?: unknown }).type === 'Buffer' &&
    Array.isArray((value as { data?: unknown }).data)
  ) {
    return Uint8Array.from((value as unknown as { data: number[] }).data)
  }

  if (Array.isArray(value)) {
    return Uint8Array.from(value.map((item) => Number(item ?? 0)))
  }

  throw new Error('Stored file chunk could not be decoded.')
}

function concatBytes(chunks: Uint8Array[], totalSize: number) {
  const merged = new Uint8Array(totalSize)
  let offset = 0

  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }

  return merged
}

async function sha256Hex(bytes: Uint8Array) {
  const exactBuffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer
  const digest = await crypto.subtle.digest('SHA-256', exactBuffer)
  return [...new Uint8Array(digest)]
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('')
}

async function writeStorageCache(
  env: Pick<AppBindings, 'APP_CACHE'>,
  key: string,
  file: {
    fileName: string
    contentType: string
    byteSize: number
    sha256Hex: string | null
    bytes: Uint8Array
  },
) {
  if (file.byteSize > STORAGE_CACHE_LIMIT_BYTES) {
    return
  }

  const payload: CachedStoredFile = {
    fileName: file.fileName,
    contentType: file.contentType,
    byteSize: file.byteSize,
    sha256Hex: file.sha256Hex,
    bytesBase64: bytesToBase64(file.bytes),
  }

  await env.APP_CACHE.put(storageCacheKey(key), JSON.stringify(payload), {
    expirationTtl: STORAGE_CACHE_TTL_SECONDS,
  })
}

async function readStorageCache(
  env: Pick<AppBindings, 'APP_CACHE'>,
  key: string,
) {
  const cached = await env.APP_CACHE.get(storageCacheKey(key), 'json')
  if (!cached || typeof cached !== 'object') {
    return null
  }

  const value = cached as CachedStoredFile
  if (
    typeof value.fileName !== 'string' ||
    typeof value.contentType !== 'string' ||
    typeof value.byteSize !== 'number' ||
    typeof value.bytesBase64 !== 'string'
  ) {
    return null
  }

  return {
    fileName: value.fileName,
    contentType: value.contentType,
    byteSize: value.byteSize,
    sha256Hex: typeof value.sha256Hex === 'string' ? value.sha256Hex : null,
    bytes: base64ToBytes(value.bytesBase64),
  }
}

export async function putFile(
  env: Pick<AppBindings, 'DB' | 'APP_CACHE'>,
  key: string,
  file: File,
  metadata: Record<string, string> = {},
) {
  const existing = await dbFirst<{ id: string }>(
    env.DB,
    `
      SELECT id
      FROM managed_files
      WHERE storage_key = ?
      LIMIT 1
    `,
    [key],
  )

  if (existing?.id) {
    await dbRun(env.DB, `DELETE FROM managed_file_chunks WHERE file_id = ?`, [existing.id])
    await dbRun(env.DB, `DELETE FROM managed_files WHERE id = ?`, [existing.id])
  }

  const bytes = new Uint8Array(await file.arrayBuffer())
  const fileId = crypto.randomUUID()
  const now = dhakaNow()
  const contentType = file.type || 'application/octet-stream'
  const chunkCount = Math.max(1, Math.ceil(bytes.byteLength / STORAGE_CHUNK_BYTES))
  const digest = await sha256Hex(bytes)
  const assetKind = metadata.assetKind || key.split('/')[0] || 'file'

  await dbRun(
    env.DB,
    `
      INSERT INTO managed_files (
        id,
        storage_key,
        asset_kind,
        file_name,
        content_type,
        byte_size,
        chunk_count,
        sha256_hex,
        metadata_json,
        created_by_user_id,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      fileId,
      key,
      assetKind,
      file.name,
      contentType,
      bytes.byteLength,
      chunkCount,
      digest,
      Object.keys(metadata).length > 0 ? JSON.stringify(metadata) : null,
      metadata.uploadedBy ?? metadata.requestedBy ?? null,
      now,
      now,
    ],
  )

  for (let chunkIndex = 0; chunkIndex < chunkCount; chunkIndex += 1) {
    const start = chunkIndex * STORAGE_CHUNK_BYTES
    const end = Math.min(start + STORAGE_CHUNK_BYTES, bytes.byteLength)
    const chunk = bytes.slice(start, end)

    await dbRun(
      env.DB,
      `
        INSERT INTO managed_file_chunks (
          id,
          file_id,
          chunk_index,
          byte_size,
          body,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      [crypto.randomUUID(), fileId, chunkIndex, chunk.byteLength, chunk, now],
    )
  }

  await writeStorageCache(env, key, {
    fileName: file.name,
    contentType,
    byteSize: bytes.byteLength,
    sha256Hex: digest,
    bytes,
  })

  return key
}

export async function serveFile(
  env: Pick<AppBindings, 'DB' | 'APP_CACHE'>,
  key: string,
) {
  const cached = await readStorageCache(env, key)
  if (cached) {
    const headers = new Headers({
      'content-type': cached.contentType,
      'content-length': String(cached.byteSize),
      'cache-control': 'private, max-age=300',
    })

    if (cached.sha256Hex) {
      headers.set('etag', `"${cached.sha256Hex}"`)
    }

    return new Response(cached.bytes, { headers })
  }

  const file = await dbFirst<StoredFileRow>(
    env.DB,
    `
      SELECT
        id,
        file_name AS fileName,
        content_type AS contentType,
        byte_size AS byteSize,
        sha256_hex AS sha256Hex
      FROM managed_files
      WHERE storage_key = ?
        AND deleted_at IS NULL
      LIMIT 1
    `,
    [key],
  )

  if (!file) {
    return new Response(JSON.stringify({ ok: false, error: { code: 'file_not_found', message: 'File not found' } }), {
      status: 404,
      headers: {
        'content-type': 'application/json; charset=utf-8',
      },
    })
  }

  const rows = await dbAll<StoredFileChunkRow>(
    env.DB,
    `
      SELECT
        chunk_index AS chunkIndex,
        body
      FROM managed_file_chunks
      WHERE file_id = ?
      ORDER BY chunk_index ASC
    `,
    [file.id],
  )

  const chunks = rows
    .sort((left, right) => Number(left.chunkIndex) - Number(right.chunkIndex))
    .map((row) => coerceBytes(row.body))
  const bytes = concatBytes(chunks, Number(file.byteSize ?? 0))

  await writeStorageCache(env, key, {
    fileName: file.fileName,
    contentType: file.contentType,
    byteSize: Number(file.byteSize ?? bytes.byteLength),
    sha256Hex: file.sha256Hex,
    bytes,
  })

  const headers = new Headers({
    'content-type': file.contentType,
    'content-length': String(file.byteSize),
    'cache-control': 'private, max-age=300',
  })
  if (file.sha256Hex) {
    headers.set('etag', `"${file.sha256Hex}"`)
  }

  return new Response(bytes, { headers })
}

export function fileErrorResponse(c: Parameters<typeof apiError>[0], message: string) {
  return apiError(c, 400, 'file_upload_invalid', message)
}
