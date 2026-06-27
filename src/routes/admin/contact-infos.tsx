import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Trash2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { getSiteSettingsFn, setSiteSettingFn, type SiteSettings, type Horaire, type Address } from '@/server/fns/settings'

export const Route = createFileRoute('/admin/contact-infos')({
  loader: () => getSiteSettingsFn(),
  component: ContactInfosAdmin,
})

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-3">
      <h2 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">{title}</h2>
      {children}
    </div>
  )
}

function ContactInfosAdmin() {
  const initial = Route.useLoaderData()
  const [addresses, setAddresses] = useState<Address[]>(initial.contact_addresses)
  const [horaires, setHoraires] = useState<Horaire[]>(initial.contact_horaires)
  const [bureau, setBureau] = useState<string[]>(initial.contact_bureau)
  const [email, setEmail] = useState(initial.contact_email)
  const [siret, setSiret] = useState(initial.contact_siret)
  const [saving, setSaving] = useState<string | null>(null)

  async function saveKey(key: keyof SiteSettings, value: string) {
    setSaving(key)
    try {
      await setSiteSettingFn({ data: { key, value } })
      toast.success('Enregistré')
    } catch (e: any) { toast.error(e.message) }
    finally { setSaving(null) }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Infos contact</h1>

      {/* Adresses */}
      <Section title="Adresses">
        <div className="space-y-4">
          {addresses.map((addr, i) => (
            <div key={i} className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Adresse {i + 1}</span>
                <Button type="button" variant="ghost" size="icon" onClick={() => setAddresses(prev => prev.filter((_, j) => j !== i))}>
                  <Trash2 size={15} className="text-destructive" />
                </Button>
              </div>
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-xs">Nom du lieu</Label>
                  <Input value={addr.name} onChange={e => setAddresses(prev => prev.map((v, j) => j === i ? { ...v, name: e.target.value } : v))} placeholder="Gymnase Pierre Comet" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Rue</Label>
                  <Input value={addr.street} onChange={e => setAddresses(prev => prev.map((v, j) => j === i ? { ...v, street: e.target.value } : v))} placeholder="12 Rue de la Halle" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Code postal + Ville</Label>
                  <Input value={addr.city} onChange={e => setAddresses(prev => prev.map((v, j) => j === i ? { ...v, city: e.target.value } : v))} placeholder="65420 Ibos" />
                </div>
              </div>
            </div>
          ))}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => setAddresses(prev => [...prev, { name: '', street: '', city: '' }])}>
          <Plus size={14} className="mr-1" /> Ajouter une adresse
        </Button>
        <div>
          <Button size="sm" disabled={saving === 'contact_addresses'} onClick={() => saveKey('contact_addresses', JSON.stringify(addresses.filter(a => a.name.trim() || a.street.trim() || a.city.trim())))}>
            {saving === 'contact_addresses' ? 'Sauvegarde…' : 'Enregistrer'}
          </Button>
        </div>
      </Section>

      {/* Email + SIRET */}
      <Section title="Coordonnées">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Email</Label>
            <div className="flex gap-2">
              <Input value={email} onChange={e => setEmail(e.target.value)} placeholder="ibosvolley@laposte.net" className="flex-1" />
              <Button size="sm" disabled={saving === 'contact_email'} onClick={() => saveKey('contact_email', email)}>
                {saving === 'contact_email' ? '…' : 'Enregistrer'}
              </Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Numéro SIRET</Label>
            <div className="flex gap-2">
              <Input value={siret} onChange={e => setSiret(e.target.value)} placeholder="XXX XXX XXX XXXXX" className="flex-1" />
              <Button size="sm" disabled={saving === 'contact_siret'} onClick={() => saveKey('contact_siret', siret)}>
                {saving === 'contact_siret' ? '…' : 'Enregistrer'}
              </Button>
            </div>
          </div>
        </div>
      </Section>

      {/* Horaires */}
      <Section title="Horaires">
        <div className="space-y-2">
          {horaires.length > 0 && (
            <div className="grid grid-cols-[1fr_1fr_auto] gap-2 mb-1 px-1">
              <span className="text-xs text-muted-foreground font-medium">Jour</span>
              <span className="text-xs text-muted-foreground font-medium">Heure</span>
            </div>
          )}
          {horaires.map((h, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
              <Input
                value={h.jour}
                onChange={e => setHoraires(prev => prev.map((v, j) => j === i ? { ...v, jour: e.target.value } : v))}
                placeholder="Lun — Ven"
              />
              <Input
                value={h.heure}
                onChange={e => setHoraires(prev => prev.map((v, j) => j === i ? { ...v, heure: e.target.value } : v))}
                placeholder="17h — 21h"
              />
              <Button type="button" variant="ghost" size="icon" onClick={() => setHoraires(prev => prev.filter((_, j) => j !== i))}>
                <Trash2 size={16} className="text-destructive" />
              </Button>
            </div>
          ))}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => setHoraires(prev => [...prev, { jour: '', heure: '' }])}>
          <Plus size={14} className="mr-1" /> Ajouter un créneau
        </Button>
        <div>
          <Button size="sm" disabled={saving === 'contact_horaires'} onClick={() => saveKey('contact_horaires', JSON.stringify(horaires.filter(h => h.jour.trim() || h.heure.trim())))}>
            {saving === 'contact_horaires' ? 'Sauvegarde…' : 'Enregistrer'}
          </Button>
        </div>
      </Section>

      {/* Bureau */}
      <Section title="Membres du bureau">
        <div className="space-y-2">
          {bureau.map((member, i) => (
            <div key={i} className="flex gap-2">
              <Input
                value={member}
                onChange={e => setBureau(prev => prev.map((v, j) => j === i ? e.target.value : v))}
                placeholder="Président : Jean Dupont"
              />
              <Button type="button" variant="ghost" size="icon" onClick={() => setBureau(prev => prev.filter((_, j) => j !== i))}>
                <Trash2 size={16} className="text-destructive" />
              </Button>
            </div>
          ))}
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => setBureau(prev => [...prev, ''])}>
          <Plus size={14} className="mr-1" /> Ajouter un membre
        </Button>
        <div>
          <Button size="sm" disabled={saving === 'contact_bureau'} onClick={() => saveKey('contact_bureau', JSON.stringify(bureau.filter(m => m.trim())))}>
            {saving === 'contact_bureau' ? 'Sauvegarde…' : 'Enregistrer'}
          </Button>
        </div>
      </Section>
    </div>
  )
}
