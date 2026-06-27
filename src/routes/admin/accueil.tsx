import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { getSiteSettingsFn, setSiteSettingFn, type SiteSettings } from '@/server/fns/settings'

export const Route = createFileRoute('/admin/accueil')({
  loader: () => getSiteSettingsFn(),
  component: AccueilAdmin,
})

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <h2 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">{title}</h2>
      {children}
    </div>
  )
}

function AccueilAdmin() {
  const initial = Route.useLoaderData()
  const [hero, setHero] = useState({
    hero_badge: initial.hero_badge,
    hero_title: initial.hero_title,
    hero_title_accent: initial.hero_title_accent,
    hero_subtitle: initial.hero_subtitle,
  })
  const [stats, setStats] = useState({
    hero_stat1_value: initial.hero_stat1_value,
    hero_stat1_label: initial.hero_stat1_label,
    hero_stat2_value: initial.hero_stat2_value,
    hero_stat2_label: initial.hero_stat2_label,
    hero_stat3_value: initial.hero_stat3_value,
    hero_stat3_label: initial.hero_stat3_label,
  })
  const [savingHero, setSavingHero] = useState(false)
  const [savingStats, setSavingStats] = useState(false)

  async function saveHero() {
    setSavingHero(true)
    try {
      await Promise.all(
        (Object.entries(hero) as [keyof SiteSettings, string][]).map(([key, value]) =>
          setSiteSettingFn({ data: { key, value } })
        )
      )
      toast.success('Enregistré')
    } catch (e: any) { toast.error(e.message) }
    finally { setSavingHero(false) }
  }

  async function saveStats() {
    setSavingStats(true)
    try {
      await Promise.all(
        (Object.entries(stats) as [keyof SiteSettings, string][]).map(([key, value]) =>
          setSiteSettingFn({ data: { key, value } })
        )
      )
      toast.success('Enregistré')
    } catch (e: any) { toast.error(e.message) }
    finally { setSavingStats(false) }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Accueil</h1>

      <Section title="Hero">
        <div className="space-y-1.5">
          <Label>Badge <span className="text-xs font-normal text-muted-foreground">(ex: Saison 2025 — 2026)</span></Label>
          <Input value={hero.hero_badge} onChange={e => setHero(h => ({ ...h, hero_badge: e.target.value }))} placeholder="Saison 2025 — 2026" />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Titre principal</Label>
            <Input value={hero.hero_title} onChange={e => setHero(h => ({ ...h, hero_title: e.target.value }))} placeholder="Plus qu'un club." />
          </div>
          <div className="space-y-1.5">
            <Label>Titre accentué <span className="text-xs font-normal text-accent-red">(en rouge)</span></Label>
            <Input value={hero.hero_title_accent} onChange={e => setHero(h => ({ ...h, hero_title_accent: e.target.value }))} placeholder="Une passion." />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Sous-titre</Label>
          <Textarea value={hero.hero_subtitle} onChange={e => setHero(h => ({ ...h, hero_subtitle: e.target.value }))} rows={3} className="resize-none" />
        </div>
        <Button onClick={saveHero} disabled={savingHero} size="sm">
          {savingHero ? 'Sauvegarde…' : 'Enregistrer le hero'}
        </Button>
      </Section>

      <Section title="Statistiques">
        <div className="space-y-3">
          {([
            ['hero_stat1_value', 'hero_stat1_label'],
            ['hero_stat2_value', 'hero_stat2_label'],
            ['hero_stat3_value', 'hero_stat3_label'],
          ] as const).map(([valKey, lblKey], i) => (
            <div key={i} className="grid grid-cols-2 gap-3 items-end">
              <div className="space-y-1.5">
                <Label className="text-xs">{`Stat ${i + 1} — Valeur`}</Label>
                <Input value={stats[valKey]} onChange={e => setStats(s => ({ ...s, [valKey]: e.target.value }))} placeholder="145" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{`Stat ${i + 1} — Label`}</Label>
                <Input value={stats[lblKey]} onChange={e => setStats(s => ({ ...s, [lblKey]: e.target.value }))} placeholder="Licenciés" />
              </div>
            </div>
          ))}
        </div>
        <Button onClick={saveStats} disabled={savingStats} size="sm">
          {savingStats ? 'Sauvegarde…' : 'Enregistrer les stats'}
        </Button>
      </Section>
    </div>
  )
}
