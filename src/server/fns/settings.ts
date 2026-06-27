import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { RowDataPacket } from 'mysql2'
import { getDb } from '../db'
import { requireAuth } from '../lib/requireAuth'

export type Horaire = { jour: string; heure: string }
export type Address = { name: string; street: string; city: string }

export type SiteSettings = {
  inscription_fede_url: string
  contact_addresses: Address[]
  contact_email: string
  contact_horaires: Horaire[]
  contact_siret: string
  contact_bureau: string[]
  social_facebook: string
  social_instagram: string
  social_tiktok: string
  partenaires_don_libre_text: string
  partenaires_cta_title: string
  partenaires_cta_text: string
  hero_badge: string
  hero_title: string
  hero_title_accent: string
  hero_subtitle: string
  hero_stat1_value: string
  hero_stat1_label: string
  hero_stat2_value: string
  hero_stat2_label: string
  hero_stat3_value: string
  hero_stat3_label: string
}

const JSON_FIELDS = ['contact_addresses', 'contact_horaires', 'contact_bureau'] as const

const DEFAULTS: SiteSettings = {
  inscription_fede_url: '',
  contact_addresses: [{ name: 'Gymnase Pierre Comet', street: '12 Rue de la Halle', city: '65420 Ibos' }],
  contact_email: 'ibosvolley@laposte.net',
  contact_horaires: [
    { jour: 'Lun — Ven', heure: '17h — 21h' },
    { jour: 'Samedi', heure: '9h — 18h' },
  ],
  contact_siret: '',
  contact_bureau: [],
  social_facebook: '',
  social_instagram: '',
  social_tiktok: '',
  partenaires_don_libre_text: "Possibilité de don libre à partir de 50 € — avec visuel sur les pages Facebook et Instagram du club.",
  partenaires_cta_title: 'Devenir partenaire',
  partenaires_cta_text: "Vous souhaitez soutenir le club et associer votre marque à nos valeurs sportives ? Contactez-nous par email pour discuter d'un partenariat sur mesure.",
  hero_badge: 'Saison 2025 — 2026',
  hero_title: "Plus qu'un club.",
  hero_title_accent: 'Une passion.',
  hero_subtitle: "Club familial de 145 licenciés avec des équipes de tout âge, allant des babys aux équipes séniors et loisirs. Notre équipe première féminine évolue au niveau Pré-Nationale — notre ambition : la montée en Nationale 3.",
  hero_stat1_value: '145',
  hero_stat1_label: 'Licenciés',
  hero_stat2_value: 'Pré-Nat.',
  hero_stat2_label: 'Équipe 1 féminine',
  hero_stat3_value: '65 & 64',
  hero_stat3_label: 'Départements',
}

export const getSiteSettingsFn = createServerFn({ method: 'GET' }).handler(async () => {
  const [rows] = await getDb().execute<RowDataPacket[]>(
    "SELECT `key`, value FROM settings WHERE `key` NOT LIKE 'page_%'"
  )
  const result = { ...DEFAULTS, contact_addresses: DEFAULTS.contact_addresses.map(a => ({ ...a })), contact_horaires: [...DEFAULTS.contact_horaires], contact_bureau: [...DEFAULTS.contact_bureau] }
  for (const row of rows as any[]) {
    const k = row.key as string
    if (!(k in result)) continue
    if ((JSON_FIELDS as readonly string[]).includes(k)) {
      try { (result as any)[k] = JSON.parse(row.value) } catch { /* keep default */ }
    } else {
      (result as any)[k] = row.value ?? ''
    }
  }
  return result
})

export const setSiteSettingFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ key: z.string(), value: z.string() }))
  .handler(async ({ data }) => {
    await requireAuth()
    await getDb().execute(
      'INSERT INTO settings (`key`, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = ?',
      [data.key, data.value, data.value]
    )
    return { success: true }
  })
