import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { getSiteSettingsFn, setSiteSettingFn, type SiteSettings } from '@/server/fns/settings'

export const Route = createFileRoute('/admin/reglages')({
  loader: () => getSiteSettingsFn(),
  component: ReglagesAdmin,
})

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <h2 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">{title}</h2>
      {children}
    </div>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      {children}
    </div>
  )
}

function ReglagesAdmin() {
  const initial = Route.useLoaderData()
  const [settings, setSettings] = useState<SiteSettings>(initial)
  const [saving, setSaving] = useState<string | null>(null)

  function set(key: keyof SiteSettings, value: string) {
    setSettings(s => ({ ...s, [key]: value }))
  }

  async function save(key: keyof SiteSettings) {
    setSaving(key)
    try {
      await setSiteSettingFn({ data: { key, value: settings[key] } })
      toast.success('Enregistré')
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(null)
    }
  }

  async function saveSocials() {
    setSaving('socials')
    try {
      await Promise.all([
        setSiteSettingFn({ data: { key: 'social_facebook', value: settings.social_facebook } }),
        setSiteSettingFn({ data: { key: 'social_instagram', value: settings.social_instagram } }),
        setSiteSettingFn({ data: { key: 'social_tiktok', value: settings.social_tiktok } }),
      ])
      toast.success('Enregistré')
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Réglages</h1>

      <Section title="Réseaux sociaux">
        <Field label="Facebook">
          <Input value={settings.social_facebook} onChange={e => set('social_facebook', e.target.value)} placeholder="https://www.facebook.com/..." />
        </Field>
        <Field label="Instagram">
          <Input value={settings.social_instagram} onChange={e => set('social_instagram', e.target.value)} placeholder="https://www.instagram.com/..." />
        </Field>
        <Field label="TikTok">
          <Input value={settings.social_tiktok} onChange={e => set('social_tiktok', e.target.value)} placeholder="https://www.tiktok.com/..." />
        </Field>
        <Button onClick={saveSocials} disabled={!!saving} size="sm">
          {saving === 'socials' ? 'Sauvegarde…' : 'Enregistrer les réseaux'}
        </Button>
      </Section>

      <Section title="Fédération">
        <Field label="Lien d'inscription (FFVB)" hint="Affiché sur la page Équipes pour rediriger vers le site officiel de la FFVB.">
          <div className="flex gap-2">
            <Input
              value={settings.inscription_fede_url}
              onChange={e => set('inscription_fede_url', e.target.value)}
              placeholder="https://www.ffvb.org/licences/..."
              className="flex-1"
            />
            <Button onClick={() => save('inscription_fede_url')} disabled={saving === 'inscription_fede_url'} size="sm">
              {saving === 'inscription_fede_url' ? '…' : 'Enregistrer'}
            </Button>
          </div>
        </Field>
      </Section>

    </div>
  )
}
