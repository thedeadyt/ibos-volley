import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type EquipeTarif = { id: number; name: string; category: string; price: number | null }

export const getTarifsFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>(
    'SELECT id, name, category, price FROM equipes ORDER BY category, name'
  )
  return (rows as any[]).map(r => ({
    ...r,
    price: r.price !== null ? Number(r.price) : null,
  })) as EquipeTarif[]
})

export const updateEquipePriceFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    id: z.number(),
    price: z.preprocess(
      v => (v === '' || v === null || v === undefined ? null : Number(v)),
      z.number().positive().nullable()
    ),
  }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('UPDATE equipes SET price = ? WHERE id = ?', [data.price, data.id])
    return { success: true }
  })
