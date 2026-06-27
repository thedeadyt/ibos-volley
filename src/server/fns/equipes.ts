import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type Horaire = { id: number; jour: string; heure: string; lieu: string; sort_order: number }
export type Equipe = {
  id: number; name: string; category: string; coach: string;
  location: string; days: string; hours: string; description: string;
  image_url: string | null; sort_order: number; calendar_url: string | null; horaires: Horaire[]
}

export const horaireSchema = z.object({
  jour: z.string().min(1),
  heure: z.string().min(1),
  lieu: z.string().default(''),
  sort_order: z.number().default(0),
})

const equipeSchema = z.object({
  name: z.string().min(1),
  category: z.string(),
  coach: z.string(),
  location: z.string().default(''),
  days: z.string().default(''),
  hours: z.string().default(''),
  description: z.string(),
  image_url: z.string().optional(),
  calendar_url: z.string().optional(),
  horaires: z.array(horaireSchema).default([]),
})

async function saveHoraires(equipe_id: number, horaires: z.infer<typeof horaireSchema>[]) {
  const conn = await getDb().getConnection()
  try {
    await conn.beginTransaction()
    await conn.execute('DELETE FROM equipe_horaires WHERE equipe_id = ?', [equipe_id])
    for (let i = 0; i < horaires.length; i++) {
      const h = horaires[i]
      await conn.execute(
        'INSERT INTO equipe_horaires (equipe_id, jour, heure, lieu, sort_order) VALUES (?, ?, ?, ?, ?)',
        [equipe_id, h.jour, h.heure, h.lieu, i]
      )
    }
    await conn.commit()
  } catch (e) {
    await conn.rollback()
    throw e
  } finally {
    conn.release()
  }
}

export const getEquipesFn = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getDb()
  const [equipeRows] = await db.execute<RowDataPacket[]>('SELECT * FROM equipes ORDER BY sort_order, id')
  const [horaireRows] = await db.execute<RowDataPacket[]>(
    'SELECT * FROM equipe_horaires ORDER BY equipe_id, sort_order'
  )
  const byEquipe = (horaireRows as any[]).reduce<Record<number, Horaire[]>>((acc, h) => {
    if (!acc[h.equipe_id]) acc[h.equipe_id] = []
    acc[h.equipe_id].push({ id: h.id, jour: h.jour, heure: h.heure, lieu: h.lieu, sort_order: h.sort_order })
    return acc
  }, {})
  return (equipeRows as any[]).map(e => ({ ...e, horaires: byEquipe[e.id] ?? [] })) as Equipe[]
})

export const createEquipeFn = createServerFn({ method: 'POST' })
  .inputValidator(equipeSchema)
  .handler(async ({ data }) => {
    await requireAuth()
    const [countRows] = await getDb().execute<RowDataPacket[]>('SELECT COUNT(*) as cnt FROM equipes')
    const nextOrder = (countRows[0] as any).cnt
    const [result] = await getDb().execute<ResultSetHeader>(
      'INSERT INTO equipes (name,category,coach,location,days,hours,description,image_url,sort_order,calendar_url) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [data.name, data.category, data.coach, data.location, data.days, data.hours, data.description, data.image_url || null, nextOrder, data.calendar_url || null]
    )
    await saveHoraires(result.insertId, data.horaires)
    return { id: result.insertId }
  })

export const updateEquipeFn = createServerFn({ method: 'POST' })
  .inputValidator(equipeSchema.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute(
      'UPDATE equipes SET name=?,category=?,coach=?,location=?,days=?,hours=?,description=?,image_url=?,calendar_url=? WHERE id=?',
      [data.name, data.category, data.coach, data.location, data.days, data.hours, data.description, data.image_url || null, data.calendar_url || null, data.id]
    )
    await saveHoraires(data.id, data.horaires)
    return { success: true }
  })

export const deleteEquipeFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('DELETE FROM equipes WHERE id = ?', [data.id])
    return { success: true }
  })

export const reorderEquipesFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ orderedIds: z.array(z.number()) }))
  .handler(async ({ data }) => {
    await requireAuth()
    const conn = await getDb().getConnection()
    try {
      await conn.beginTransaction()
      for (let i = 0; i < data.orderedIds.length; i++) {
        await conn.execute('UPDATE equipes SET sort_order = ? WHERE id = ?', [i, data.orderedIds[i]])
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

export const setEquipeHorairesFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    equipe_id: z.number(),
    horaires: z.array(horaireSchema),
  }))
  .handler(async ({ data }) => {
    await requireAuth()
    await saveHoraires(data.equipe_id, data.horaires)
    return { success: true }
  })
