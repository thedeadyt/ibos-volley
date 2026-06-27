import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type Role = { id: number; name: string; label: string; can_equipes: boolean; can_boutique: boolean; can_alune: boolean; can_actualites: boolean; can_partenaires: boolean }

const roleSchema = z.object({
  name: z.string().min(1), label: z.string().min(1),
  can_equipes: z.boolean(), can_boutique: z.boolean(), can_alune: z.boolean(),
  can_actualites: z.boolean(), can_partenaires: z.boolean(),
})

export const getRolesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>('SELECT * FROM roles ORDER BY id')
  return rows as Role[]
})

export const createRoleFn = createServerFn({ method: 'POST' })
  .inputValidator(roleSchema)
  .handler(async ({ data }) => {
    await requireAuth()
    const [result] = await getDb().execute<ResultSetHeader>(
      'INSERT INTO roles (name,label,can_equipes,can_boutique,can_alune,can_actualites,can_partenaires) VALUES (?,?,?,?,?,?,?)',
      [data.name, data.label, data.can_equipes, data.can_boutique, data.can_alune, data.can_actualites, data.can_partenaires]
    )
    return { id: result.insertId }
  })

export const updateRoleFn = createServerFn({ method: 'POST' })
  .inputValidator(roleSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute(
      'UPDATE roles SET name=?,label=?,can_equipes=?,can_boutique=?,can_alune=?,can_actualites=?,can_partenaires=? WHERE id=?',
      [data.name, data.label, data.can_equipes, data.can_boutique, data.can_alune, data.can_actualites, data.can_partenaires, data.id]
    )
    return { success: true }
  })

export const deleteRoleFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('DELETE FROM roles WHERE id = ?', [data.id])
    return { success: true }
  })
