import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type Actualite = { id: number; title: string; date: string; excerpt: string; image_type: 'team' | 'training' | 'ball'; image_url: string }

const actualiteSchema = z.object({
  title: z.string().min(1), date: z.string(),
  excerpt: z.string(), image_type: z.enum(['team', 'training', 'ball']),
  image_url: z.string().optional(),
})

export const getActualitesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM actualites ORDER BY date DESC')
  return rows as Actualite[]
})

export const createActualiteFn = createServerFn({ method: 'POST' })
  .inputValidator(actualiteSchema)
  .handler(async ({ data }) => {
    await requireAuth()
    const [result] = await getDb().execute<ResultSetHeader>(
      'INSERT INTO actualites (title,date,excerpt,image_type,image_url) VALUES (?,?,?,?,?)',
      [data.title, data.date, data.excerpt, data.image_type, data.image_url || null]
    )
    return { id: result.insertId }
  })

export const updateActualiteFn = createServerFn({ method: 'POST' })
  .inputValidator(actualiteSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute(
      'UPDATE actualites SET title=?,date=?,excerpt=?,image_type=?,image_url=? WHERE id=?',
      [data.title, data.date, data.excerpt, data.image_type, data.image_url || null, data.id]
    )
    return { success: true }
  })

export const deleteActualiteFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('DELETE FROM actualites WHERE id = ?', [data.id])
    return { success: true }
  })
