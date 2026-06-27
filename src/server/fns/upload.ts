import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { writeFile, mkdir } from 'fs/promises'
import { join, extname } from 'path'
import { requireAuth } from '../lib/requireAuth'

const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp'])
const ALLOWED_MIME = /^data:image\/(jpeg|png|gif|webp);base64,/

export const uploadImageFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ filename: z.string(), data: z.string() }))
  .handler(async ({ data }) => {
    await requireAuth()
    const ext = extname(data.filename).toLowerCase()
    if (!ALLOWED_EXTS.has(ext)) throw new Error('Type de fichier non autorisé (jpg, png, gif, webp uniquement)')
    if (!ALLOWED_MIME.test(data.data)) throw new Error('Contenu de fichier invalide')
    const uploadsDir = join(process.cwd(), 'public', 'uploads')
    await mkdir(uploadsDir, { recursive: true })
    const name = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`
    const base64 = data.data.replace(ALLOWED_MIME, '')
    await writeFile(join(uploadsDir, name), Buffer.from(base64, 'base64'))
    const base = (process.env.VITE_BASE_PATH ?? '').replace(/\/$/, '')
    return { url: `${base}/uploads/${name}` }
  })
