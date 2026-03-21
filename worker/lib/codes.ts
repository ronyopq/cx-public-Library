import { dhakaNow } from '@shared/utils'
import { dbFirst } from './db'

export type EntityCodeType = 'book' | 'member' | 'receipt' | 'user'

const ENTITY_CODE_PREFIX: Record<EntityCodeType, string> = {
  book: 'BK',
  member: 'MB',
  receipt: 'RE',
  user: 'US',
}

function dhakaYearToken(sourceIso?: string | null) {
  const value = sourceIso ?? dhakaNow()
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Dhaka',
    year: '2-digit',
  })
  return formatter.format(new Date(value))
}

export function formatEntityCode(entity: EntityCodeType, yearToken: string, serial: number) {
  return `${ENTITY_CODE_PREFIX[entity]}-${yearToken}-${String(serial).padStart(5, '0')}`
}

export async function nextEntityCode(
  db: D1Database,
  entity: EntityCodeType,
  sourceIso?: string | null,
) {
  const yearToken = dhakaYearToken(sourceIso)
  const now = dhakaNow()
  const row = await dbFirst<{ serial: number }>(
    db,
    `
      INSERT INTO entity_code_counters (
        entity_key,
        year_token,
        last_serial,
        updated_at
      )
      VALUES (?, ?, 1, ?)
      ON CONFLICT(entity_key, year_token)
      DO UPDATE SET
        last_serial = entity_code_counters.last_serial + 1,
        updated_at = excluded.updated_at
      RETURNING last_serial AS serial
    `,
    [entity, yearToken, now],
  )

  if (!row?.serial) {
    throw new Error(`Could not generate a ${entity} code.`)
  }

  return formatEntityCode(entity, yearToken, Number(row.serial))
}
