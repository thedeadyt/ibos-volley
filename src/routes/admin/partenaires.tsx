import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { getPartenairesFn, createPartenaireFn, updatePartenaireFn, deletePartenaireFn, type Partenaire } from '@/server/fns/partenaires'
import { getSiteSettingsFn, setSiteSettingFn, type SiteSettings } from '@/server/fns/settings'

const schema = z.object({ name: z.string().min(1,'Requis'), description: z.string(), url: z.string().url('URL invalide').or(z.literal('')) })

export const Route = createFileRoute('/admin/partenaires')({
  loader: async () => {
    const [partners, siteSettings] = await Promise.all([getPartenairesFn(), getSiteSettingsFn()])
    return { partners, siteSettings }
  },
  component: PartenairesAdmin,
})

function PartenairesAdmin() {
  const { partners: initialData, siteSettings } = Route.useLoaderData()
  const [items, setItems] = useState<Partenaire[]>(initialData)
  const [texts, setTexts] = useState({
    partenaires_don_libre_text: siteSettings.partenaires_don_libre_text,
    partenaires_cta_title: siteSettings.partenaires_cta_title,
    partenaires_cta_text: siteSettings.partenaires_cta_text,
  })
  const [savingTexts, setSavingTexts] = useState(false)

  async function saveTexts() {
    setSavingTexts(true)
    try {
      await Promise.all([
        setSiteSettingFn({ data: { key: 'partenaires_don_libre_text', value: texts.partenaires_don_libre_text } }),
        setSiteSettingFn({ data: { key: 'partenaires_cta_title', value: texts.partenaires_cta_title } }),
        setSiteSettingFn({ data: { key: 'partenaires_cta_text', value: texts.partenaires_cta_text } }),
      ])
      toast.success('Enregistré')
    } catch (e: any) { toast.error(e.message) }
    finally { setSavingTexts(false) }
  }
  const [editing, setEditing] = useState<Partenaire | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Partenaire | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)

  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const errors = form.formState.errors

  function openCreate() { form.reset({ name:'', description:'', url:'' }); setImageUrl(null); setCreating(true) }
  function openEdit(item: Partenaire) { form.reset(item); setImageUrl(item.image_url || null); setEditing(item) }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updatePartenaireFn({ data: { ...values, id: editing.id, image_url: imageUrl || '' } })
        setItems(prev => prev.map(i => i.id === editing.id ? { ...i, ...values, image_url: imageUrl || '' } : i))
        toast.success('Mis à jour')
        setEditing(null)
      } else {
        const { id } = await createPartenaireFn({ data: { ...values, image_url: imageUrl || '' } })
        setItems(prev => [...prev, { id, ...values, image_url: imageUrl || '' }])
        toast.success('Créé')
        setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deletePartenaireFn({ data: { id: deleteTarget.id } })
      setItems(prev => prev.filter(i => i.id !== deleteTarget.id))
      toast.success('Supprimé')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const PartenaireForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <ImageUpload value={imageUrl} onChange={setImageUrl} label="Logo du partenaire" />
      <div>
        <Label>Nom</Label><Input {...form.register('name')} />
        {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
      </div>
      <div><Label>Description</Label><Textarea {...form.register('description')} /></div>
      <div><Label>URL</Label><Input {...form.register('url')} placeholder="https://..." /></div>
      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div className="space-y-8">
      <div>
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Partenaires</h1>
          <Button onClick={openCreate}>+ Ajouter</Button>
        </div>
        <DataTable data={items} columns={[{ key:'name', label:'Nom' }, { key:'description', label:'Description' }, { key:'url', label:'URL' }]} onEdit={openEdit} onDelete={setDeleteTarget} />
      </div>

      <div className="rounded-xl border border-border bg-card p-5 space-y-4 max-w-2xl">
        <h2 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Textes de la page</h2>
        <div className="space-y-1.5">
          <Label>Texte don libre <span className="text-xs font-normal text-muted-foreground">(les montants en € apparaissent en rouge)</span></Label>
          <Textarea
            value={texts.partenaires_don_libre_text}
            onChange={e => setTexts(t => ({ ...t, partenaires_don_libre_text: e.target.value }))}
            rows={2}
            className="resize-none"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Titre « Devenir partenaire »</Label>
          <Input
            value={texts.partenaires_cta_title}
            onChange={e => setTexts(t => ({ ...t, partenaires_cta_title: e.target.value }))}
            placeholder="Devenir partenaire"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Texte « Devenir partenaire »</Label>
          <Textarea
            value={texts.partenaires_cta_text}
            onChange={e => setTexts(t => ({ ...t, partenaires_cta_text: e.target.value }))}
            rows={3}
            className="resize-none"
          />
        </div>
        <Button onClick={saveTexts} disabled={savingTexts} size="sm">
          {savingTexts ? 'Sauvegarde…' : 'Enregistrer les textes'}
        </Button>
      </div>

      <Dialog open={creating} onOpenChange={v => { if (!v) { setCreating(false); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Nouveau partenaire</DialogTitle></DialogHeader><PartenaireForm /></DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={v => { if (!v) { setEditing(null); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Modifier le partenaire</DialogTitle></DialogHeader><PartenaireForm /></DialogContent>
      </Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer le partenaire" description={`Supprimer "${deleteTarget?.name}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
