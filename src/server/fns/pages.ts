import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type PageSlug = 'equipes' | 'inscription' | 'a-la-une' | 'actualites' | 'partenaires' | 'boutique' | 'contact'

export const PAGES: { slug: PageSlug; label: string; path: string; description: string }[] = [
  { slug: 'equipes',      label: 'Équipes',      path: '/equipes',      description: 'Présentation des équipes et des créneaux' },
  { slug: 'inscription',  label: 'Inscription',  path: '/inscription',  description: "Tarifs et formulaire d'inscription" },
  { slug: 'a-la-une',     label: 'À la une',     path: '/a-la-une',     description: 'Actualités mises en avant' },
  { slug: 'actualites',   label: 'Actualités',   path: '/actualites',   description: 'Toutes les actualités du club' },
  { slug: 'partenaires',  label: 'Partenaires',  path: '/partenaires',  description: 'Nos partenaires et sponsors' },
  { slug: 'boutique',     label: 'Boutique',     path: '/boutique',     description: 'Articles et équipements en vente' },
  { slug: 'contact',      label: 'Contact',      path: '/contact',      description: 'Formulaire de contact' },
]

export type PageVisibility = Record<PageSlug, boolean>

export const getPageVisibilityFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>(
    "SELECT `key`, value FROM settings WHERE `key` LIKE 'page_%'"
  )
  const result = Object.fromEntries(PAGES.map(p => [p.slug, true])) as PageVisibility
  for (const row of rows as any[]) {
    const slug = (row.key as string).replace('page_', '')
    if (slug in result) (result as any)[slug] = row.value === 'true'
  }
  return result
})

export const setPageVisibilityFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({
    slug: z.enum(['equipes', 'inscription', 'a-la-une', 'actualites', 'partenaires', 'boutique', 'contact']),
    visible: z.boolean(),
  }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute(
      'INSERT INTO settings (`key`, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = ?',
      [`page_${data.slug}`, String(data.visible), String(data.visible)]
    )
    return { success: true }
  })
