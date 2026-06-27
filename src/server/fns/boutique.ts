import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type Produit = { id: number; name: string; price: number; description: string; image_url: string }

const produitSchema = z.object({ name: z.string().min(1), price: z.number().positive(), description: z.string(), image_url: z.string().optional() })

export const getProduitsFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM produits ORDER BY id')
  return rows as Produit[]
})

export const createProduitFn = createServerFn({ method: 'POST' })
  .inputValidator(produitSchema)
  .handler(async ({ data }) => {
    await requireAuth()
    const [result] = await getDb().execute<ResultSetHeader>(
      'INSERT INTO produits (name,price,description,image_url) VALUES (?,?,?,?)',
      [data.name, data.price, data.description, data.image_url || null]
    )
    return { id: result.insertId }
  })

export const updateProduitFn = createServerFn({ method: 'POST' })
  .inputValidator(produitSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute(
      'UPDATE produits SET name=?,price=?,description=?,image_url=? WHERE id=?',
      [data.name, data.price, data.description, data.image_url || null, data.id]
    )
    return { success: true }
  })

export const deleteProduitFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('DELETE FROM produits WHERE id = ?', [data.id])
    return { success: true }
  })
