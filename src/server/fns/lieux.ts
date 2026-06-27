import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type Lieu = {
  id: number
  name: string
  address: string
  sort_order: number
}

const lieuSchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  sort_order: z.number().default(0),
})

export const getLieuxFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT id, name, address, sort_order FROM lieux ORDER BY sort_order, id')
  return rows as Lieu[]
})

export const createLieuFn = createServerFn({ method: 'POST' })
  .inputValidator(lieuSchema)
  .handler(async ({ data }) => {
    await requireAuth()
    const [result] = await getDb().execute<ResultSetHeader>(
      'INSERT INTO lieux (name, address, sort_order) VALUES (?, ?, ?)',
      [data.name, data.address, data.sort_order]
    )
    return { id: result.insertId }
  })

export const updateLieuFn = createServerFn({ method: 'POST' })
  .inputValidator(lieuSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute(
      'UPDATE lieux SET name=?, address=?, sort_order=? WHERE id=?',
      [data.name, data.address, data.sort_order, data.id]
    )
    return { success: true }
  })

export const deleteLieuFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('DELETE FROM lieux WHERE id = ?', [data.id])
    return { success: true }
  })

export function lieuUrls(lieu: Lieu) {
  const q = encodeURIComponent(lieu.address)
  return {
    embed_url: `https://maps.google.com/maps?q=${q}&output=embed&z=16`,
    map_url: `https://www.google.com/maps/search/?api=1&query=${q}`,
    directions_url: `https://www.google.com/maps/dir/?api=1&destination=${q}`,
  }
}
