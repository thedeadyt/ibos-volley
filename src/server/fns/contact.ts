import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { sendContactEmail } from '@/lib/email'
import { getDb } from '../db'
import type { RowDataPacket } from 'mysql2'

export const getContactTeamsFn = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getDb()
  const [rows] = await db.execute<RowDataPacket[]>('SELECT id, name, category FROM equipes ORDER BY category, name')
  return rows as { id: number; name: string; category: string }[]
})

export const sendContactFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    firstname: z.string().min(1),
    lastname: z.string().min(1),
    email: z.string().email(),
    phone: z.string().optional(),
    subject: z.string().min(1),
    message: z.string().min(1),
    team: z.string().optional(),
  }))
  .handler(async ({ data }) => {
    await sendContactEmail(data)
    return { success: true }
  })
