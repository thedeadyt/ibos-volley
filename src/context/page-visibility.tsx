import { createContext, useContext } from 'react'
import type { PageVisibility } from '@/server/fns/pages'

const defaultVisibility: PageVisibility = {
  equipes: true,
  inscription: true,
  'a-la-une': true,
  actualites: true,
  partenaires: true,
  boutique: true,
  contact: true,
}

export const PageVisibilityContext = createContext<PageVisibility>(defaultVisibility)

export function usePageVisibility() {
  return useContext(PageVisibilityContext)
}
