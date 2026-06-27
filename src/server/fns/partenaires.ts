import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type Partenaire = { id: number; name: string; description: string; url: string; image_url: string }

const partenaireSchema = z.object({ name: z.string().min(1), description: z.string(), url: z.string(), image_url: z.string().optional() })

export const getPartenairesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM partenaires ORDER BY id')
  return rows as Partenaire[]
})

export const createPartenaireFn = createServerFn({ method: 'POST' })
  .inputValidator(partenaireSchema)
  .handler(async ({ data }) => {
    await requireAuth()
    const [result] = await getDb().execute<ResultSetHeader>(
      'INSERT INTO partenaires (name,description,url,image_url) VALUES (?,?,?,?)',
      [data.name, data.description, data.url, data.image_url || null]
    )
    return { id: result.insertId }
  })

export const updatePartenaireFn = createServerFn({ method: 'POST' })
  .inputValidator(partenaireSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute(
      'UPDATE partenaires SET name=?,description=?,url=?,image_url=? WHERE id=?',
      [data.name, data.description, data.url, data.image_url || null, data.id]
    )
    return { success: true }
  })

export const deletePartenaireFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('DELETE FROM partenaires WHERE id = ?', [data.id])
    return { success: true }
  })
