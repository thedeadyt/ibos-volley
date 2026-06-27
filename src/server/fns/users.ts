import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import { getDb } from '../db'
import { hashPassword, verifyPassword } from '../auth'
import { requireAuth } from '../lib/requireAuth'

export type AdminUser = { id: number; username: string; email: string; is_superadmin: boolean; totp_enabled: boolean; roles: number[] }

export const getUsersFn = createServerFn({ method: 'GET' }).handler(async () => {
  await requireAuth()
  const db = getDb()
  const [users] = await db.execute<RowDataPacket[]>('SELECT id, username, email, is_superadmin, totp_enabled FROM admin_users ORDER BY id')
  const [userRoles] = await db.execute<RowDataPacket[]>('SELECT user_id, role_id FROM admin_user_roles')
  return (users as AdminUser[]).map(u => ({
    ...u,
    roles: (userRoles as any[]).filter(r => r.user_id === u.id).map(r => r.role_id),
  }))
})

export const createUserFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ username: z.string().min(3), password: z.string().min(8), email: z.string().email(), is_superadmin: z.boolean().default(false), roleIds: z.array(z.number()).default([]) }))
  .handler(async ({ data }) => {
    await requireAuth()
    const db = getDb()
    const hash = await hashPassword(data.password)
    const [result] = await db.execute<ResultSetHeader>('INSERT INTO admin_users (username, password_hash, email, is_superadmin) VALUES (?, ?, ?, ?)', [data.username, hash, data.email, data.is_superadmin])
    const userId = result.insertId
    for (const roleId of data.roleIds) {
      await db.execute('INSERT INTO admin_user_roles (user_id, role_id) VALUES (?, ?)', [userId, roleId])
    }
    return { id: userId }
  })

export const updateUserFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number(), username: z.string().min(3), email: z.string().email(), is_superadmin: z.boolean(), roleIds: z.array(z.number()), password: z.string().optional() }))
  .handler(async ({ data }) => {
    await requireAuth()
    const db = getDb()
    if (data.password) {
      const hash = await hashPassword(data.password)
      await db.execute('UPDATE admin_users SET username=?, email=?, is_superadmin=?, password_hash=? WHERE id=?', [data.username, data.email, data.is_superadmin, hash, data.id])
    } else {
      await db.execute('UPDATE admin_users SET username=?, email=?, is_superadmin=? WHERE id=?', [data.username, data.email, data.is_superadmin, data.id])
    }
    await db.execute('DELETE FROM admin_user_roles WHERE user_id = ?', [data.id])
    for (const roleId of data.roleIds) {
      await db.execute('INSERT INTO admin_user_roles (user_id, role_id) VALUES (?, ?)', [data.id, roleId])
    }
    return { success: true }
  })

export const deleteUserFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.number() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute('DELETE FROM admin_users WHERE id = ?', [data.id])
    return { success: true }
  })

export const updateAccountFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ username: z.string().min(3), email: z.string().email(), currentPassword: z.string().min(1), newPassword: z.string().min(8).optional() }))
  .handler(async ({ data }) => {
    const session = await requireAuth()
    const db = getDb()
    const [users] = await db.execute<RowDataPacket[]>('SELECT * FROM admin_users WHERE id = ?', [session.userId])
    const user = users[0]
    if (!user) throw new Error('Utilisateur introuvable')
    if (!(await verifyPassword(data.currentPassword, user.password_hash as string))) throw new Error('Mot de passe actuel incorrect')
    if (data.newPassword) {
      const hash = await hashPassword(data.newPassword)
      await db.execute('UPDATE admin_users SET username=?, email=?, password_hash=? WHERE id=?', [data.username, data.email, hash, session.userId])
    } else {
      await db.execute('UPDATE admin_users SET username=?, email=? WHERE id=?', [data.username, data.email, session.userId])
    }
    return { success: true }
  })

export const resetTotpFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ currentPassword: z.string().min(1) }))
  .handler(async ({ data }) => {
    const session = await requireAuth()
    const db = getDb()
    const [users] = await db.execute<RowDataPacket[]>('SELECT * FROM admin_users WHERE id = ?', [session.userId])
    const user = users[0]
    if (!user) throw new Error('Utilisateur introuvable')
    if (!(await verifyPassword(data.currentPassword, user.password_hash as string))) throw new Error('Mot de passe incorrect')
    await db.execute('UPDATE admin_users SET totp_secret=NULL, totp_enabled=FALSE WHERE id=?', [session.userId])
    return { success: true }
  })
