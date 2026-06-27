import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type AlaUne = { id: number; tag: string; title: string; subtitle: string; color: 'red' | 'blue' }

const aluneSchema = z.object({ tag: z.string(), title: z.string().min(1), subtitle: z.string(), color: z.enum(['red', 'blue']) })

export const getAlaUneFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM a_la_une ORDER BY id')
  return rows as AlaUne[]
})

export const createAlaUneFn = createServerFn({ method: 'POST' })
  .inputValidator(aluneSchema)
  .handler(async ({ data }) => {
    await requireAuth()
    const [result] = await getDb().execute<ResultSetHeader>('INSERT INTO a_la_une (tag,title,subtitle,color) VALUES (?,?,?,?)', [data.tag, data.title, data.subtitle, data.color])
    return { id: result.insertId }
  })

export const updateAlaUneFn = createServerFn({ method: 'POST' })
  .inputValidator(aluneSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('UPDATE a_la_une SET tag=?,title=?,subtitle=?,color=? WHERE id=?', [data.tag, data.title, data.subtitle, data.color, data.id])
    return { success: true }
  })

export const deleteAlaUneFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('DELETE FROM a_la_une WHERE id = ?', [data.id])
    return { success: true }
  })
