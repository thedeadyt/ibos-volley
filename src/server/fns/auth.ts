import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { getCookie, setCookie, deleteCookie } from '@tanstack/react-start/server'
import type { RowDataPacket } from 'mysql2'
import { getDb } from '../db'
import { verifyPassword, createSession, signToken, verifyToken, verifySession, getUserPermissions } from '../auth'

export const loginFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ username: z.string(), password: z.string() }))
  .handler(async ({ data }) => {
    const db = getDb()
    const [rows] = await db.execute<RowDataPacket[]>('SELECT * FROM admin_users WHERE username = ?', [data.username])
    const user = rows[0]
    if (!user || !(await verifyPassword(data.password, user.password_hash as string))) {
      throw new Error('Identifiants invalides')
    }
    const sessionId = await createSession(user.id as number)
    const token = await signToken({ sid: sessionId }, '24h')
    setCookie('admin_session', token, { httpOnly: true, maxAge: 86400, path: '/', sameSite: 'strict', secure: true })
    return { success: true }
  })

export const logoutFn = createServerFn({ method: 'POST' }).handler(async () => {
  const token = getCookie('admin_session')
  if (token) {
    const payload = await verifyToken(token)
    if (payload?.sid) {
      const db = getDb()
      await db.execute('DELETE FROM admin_sessions WHERE id = ?', [payload.sid])
    }
  }
  deleteCookie('admin_session')
  return { success: true }
})

export const getCurrentUserFn = createServerFn({ method: 'GET' }).handler(async () => {
  const token = getCookie('admin_session')
  if (!token) return null
  const session = await verifySession(token)
  if (!session) return null
  const permissions = await getUserPermissions(session.userId as number, Boolean(session.is_superadmin))
  return {
    id: session.userId as number,
    username: session.username as string,
    email: session.email as string,
    is_superadmin: Boolean(session.is_superadmin),
    totp_enabled: Boolean(session.totp_enabled),
    permissions,
  }
})
