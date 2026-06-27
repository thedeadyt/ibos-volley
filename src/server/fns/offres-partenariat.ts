import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'

export type OffrePartenariat = {
  id: number
  name: string
  description: string
  price: number | null
  highlighted: boolean
  sort_order: number
}

const offreSchema = z.object({
  name: z.string().min(1),
  description: z.string(),
  price: z.number().nullable(),
  highlighted: z.boolean().default(false),
  sort_order: z.number().default(0),
})

export const getOffresPartenariatFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM offres_partenariat ORDER BY sort_order, id')
  return (rows as any[]).map(r => ({ ...r, highlighted: Boolean(r.highlighted) })) as OffrePartenariat[]
})

export const createOffrePartenariatFn = createServerFn({ method: 'POST' })
  .inputValidator(offreSchema)
  .handler(async ({ data }) => {
    const [result] = await getDb().execute<ResultSetHeader>(
      'INSERT INTO offres_partenariat (name,description,price,highlighted,sort_order) VALUES (?,?,?,?,?)',
      [data.name, data.description, data.price, data.highlighted ? 1 : 0, data.sort_order]
    )
    return { id: result.insertId }
  })

export const updateOffrePartenariatFn = createServerFn({ method: 'POST' })
  .inputValidator(offreSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute(
      'UPDATE offres_partenariat SET name=?,description=?,price=?,highlighted=?,sort_order=? WHERE id=?',
      [data.name, data.description, data.price, data.highlighted ? 1 : 0, data.sort_order, data.id]
    )
    return { success: true }
  })

export const deleteOffrePartenariatFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await getDb().execute('DELETE FROM offres_partenariat WHERE id = ?', [data.id])
    return { success: true }
  })
