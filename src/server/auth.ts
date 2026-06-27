import bcrypt from 'bcryptjs'
import { SignJWT, jwtVerify } from 'jose'
import type { RowDataPacket } from 'mysql2'
import { getDb } from './db'

function jwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.includes('change-me') || secret.length < 32) {
    throw new Error('JWT_SECRET manquant ou trop faible — configurez .env')
  }
  return new TextEncoder().encode(secret)
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function createSession(userId: number): Promise<string> {
  const db = getDb()
  const sessionId = crypto.randomUUID()
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
  await db.execute('INSERT INTO admin_sessions (id, user_id, expires_at) VALUES (?, ?, ?)', [sessionId, userId, expiresAt])
  return sessionId
}

export async function signToken(payload: Record<string, unknown>, expiresIn: string): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(expiresIn)
    .sign(jwtSecret())
}

export async function verifyToken(token: string): Promise<Record<string, unknown> | null> {
  try {
    const { payload } = await jwtVerify(token, jwtSecret())
    return payload as Record<string, unknown>
  } catch {
    return null
  }
}

export async function verifySession(token: string) {
  const payload = await verifyToken(token)
  if (!payload?.sid) return null
  const db = getDb()
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT s.id, u.id as userId, u.username, u.email, u.is_superadmin, u.totp_enabled
     FROM admin_sessions s JOIN admin_users u ON s.user_id = u.id
     WHERE s.id = ? AND s.expires_at > NOW()`,
    [payload.sid]
  )
  return rows[0] ?? null
}

export async function getUserPermissions(userId: number, isSuperadmin: boolean) {
  if (isSuperadmin) {
    return { can_equipes: true, can_boutique: true, can_alune: true, can_actualites: true, can_partenaires: true, can_users: true, can_roles: true }
  }
  const db = getDb()
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT MAX(r.can_equipes) as can_equipes, MAX(r.can_boutique) as can_boutique,
     MAX(r.can_alune) as can_alune, MAX(r.can_actualites) as can_actualites,
     MAX(r.can_partenaires) as can_partenaires
     FROM admin_user_roles ur JOIN roles r ON ur.role_id = r.id WHERE ur.user_id = ?`,
    [userId]
  )
  const p = rows[0] ?? {}
  return {
    can_equipes: Boolean(p.can_equipes), can_boutique: Boolean(p.can_boutique),
    can_alune: Boolean(p.can_alune), can_actualites: Boolean(p.can_actualites),
    can_partenaires: Boolean(p.can_partenaires), can_users: false, can_roles: false,
  }
}
