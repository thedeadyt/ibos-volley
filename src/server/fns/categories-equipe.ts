import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type CategorieEquipe = { id: number; name: string; sort_order: number }

const schema = z.object({ name: z.string().min(1) })

export const getCategoriesEquipeFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>(
    'SELECT id, name, sort_order FROM categories_equipe ORDER BY sort_order, id'
  )
  return rows as CategorieEquipe[]
})

export const createCategorieEquipeFn = createServerFn({ method: 'POST' })
  .inputValidator(schema)
  .handler(async ({ data }) => {
    await requireAuth()
    const [countRows] = await getDb().execute<RowDataPacket[]>('SELECT COUNT(*) as cnt FROM categories_equipe')
    const nextOrder = (countRows[0] as any).cnt
    const [result] = await getDb().execute<ResultSetHeader>(
      'INSERT INTO categories_equipe (name, sort_order) VALUES (?, ?)',
      [data.name, nextOrder]
    )
    return { id: result.insertId }
  })

export const updateCategorieEquipeFn = createServerFn({ method: 'POST' })
  .inputValidator(schema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('UPDATE categories_equipe SET name = ? WHERE id = ?', [data.name, data.id])
    return { success: true }
  })

export const deleteCategorieEquipeFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('DELETE FROM categories_equipe WHERE id = ?', [data.id])
    return { success: true }
  })

export const reorderCategoriesEquipeFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ orderedIds: z.array(z.number()) }))
  .handler(async ({ data }) => {
    await requireAuth()
    const conn = await getDb().getConnection()
    try {
      await conn.beginTransaction()
      for (let i = 0; i < data.orderedIds.length; i++) {
        await conn.execute('UPDATE categories_equipe SET sort_order = ? WHERE id = ?', [i, data.orderedIds[i]])
      }
      await conn.commit()
    } catch (e) {
      await conn.rollback()
      throw e
    } finally {
      conn.release()
    }
    return { success: true }
  })
