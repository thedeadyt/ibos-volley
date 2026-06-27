import { getCookie } from '@tanstack/react-start/server'
import { verifySession } from '../auth'

export async function requireAuth() {
  const token = getCookie('admin_session')
  if (!token) throw new Error('Non authentifié')
  const session = await verifySession(token)
  if (!session) throw new Error('Session invalide ou expirée')
  return session
}
