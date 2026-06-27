import { createContext, useContext } from 'react'
import type { SiteSettings } from '@/server/fns/settings'

const defaultSettings: SiteSettings = {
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

export const SiteSettingsContext = createContext<SiteSettings>(defaultSettings)

export function useSiteSettings() {
  return useContext(SiteSettingsContext)
}
