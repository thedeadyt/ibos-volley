import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket } from 'mysql2'
import { getDb } from '../db'
import { hashPassword } from '../auth'

export const setupAdminFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ token: z.string(), username: z.string().min(3), password: z.string().min(8), email: z.string().email() }))
  .handler(async ({ data }) => {
    if (!process.env.ADMIN_SETUP_TOKEN || data.token !== process.env.ADMIN_SETUP_TOKEN) throw new Error('Token invalide')
    const db = getDb()
    const [rows] = await db.execute<RowDataPacket[]>('SELECT id FROM admin_users LIMIT 1')
    if (rows.length) throw new Error('Un administrateur existe déjà')
    const hash = await hashPassword(data.password)
    await db.execute('INSERT INTO admin_users (username, password_hash, email, is_superadmin) VALUES (?, ?, ?, TRUE)', [data.username, hash, data.email])
    return { success: true }
  })
