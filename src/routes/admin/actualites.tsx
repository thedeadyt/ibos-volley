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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { ImageUpload } from '@/components/admin/ImageUpload'
import { getActualitesFn, createActualiteFn, updateActualiteFn, deleteActualiteFn, type Actualite } from '@/server/fns/actualites'

const schema = z.object({ title: z.string().min(1,'Requis'), date: z.string().min(1,'Requis'), excerpt: z.string(), image_type: z.enum(['team','training','ball']) })

export const Route = createFileRoute('/admin/actualites')({
  loader: () => getActualitesFn(),
  component: ActualitesAdmin,
})

function ActualitesAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<Actualite[]>(initialData)
  const [editing, setEditing] = useState<Actualite | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Actualite | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)

  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const errors = form.formState.errors

  function openCreate() { form.reset({ title:'', date: new Date().toISOString().split('T')[0], excerpt:'', image_type:'ball' }); setImageUrl(null); setCreating(true) }
  function openEdit(item: Actualite) { form.reset({ ...item, date: String(item.date).split('T')[0] }); setImageUrl(item.image_url || null); setEditing(item) }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updateActualiteFn({ data: { ...values, id: editing.id, image_url: imageUrl || '' } })
        setItems(prev => prev.map(i => i.id === editing.id ? { ...i, ...values, image_url: imageUrl || '' } : i))
        toast.success('Mis à jour')
        setEditing(null)
      } else {
        const { id } = await createActualiteFn({ data: { ...values, image_url: imageUrl || '' } })
        setItems(prev => [{ id, ...values, image_url: imageUrl || '' }, ...prev])
        toast.success('Créée')
        setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteActualiteFn({ data: { id: deleteTarget.id } })
      setItems(prev => prev.filter(i => i.id !== deleteTarget.id))
      toast.success('Supprimée')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const ActualiteForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <ImageUpload value={imageUrl} onChange={setImageUrl} />
      <div>
        <Label>Titre</Label><Input {...form.register('title')} />
        {errors.title && <p className="text-sm text-destructive mt-1">{errors.title.message}</p>}
      </div>
      <div>
        <Label>Date</Label><Input type="date" {...form.register('date')} />
        {errors.date && <p className="text-sm text-destructive mt-1">{errors.date.message}</p>}
      </div>
      <div><Label>Extrait</Label><Textarea {...form.register('excerpt')} /></div>
      <div>
        <Label>Image par défaut <span className="text-xs text-gray-400">(si pas d'upload)</span></Label>
        <Select defaultValue={form.getValues('image_type')} onValueChange={v => form.setValue('image_type', v as 'team'|'training'|'ball')}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ball">Ballon</SelectItem>
            <SelectItem value="team">Équipe</SelectItem>
            <SelectItem value="training">Entraînement</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Actualités</h1>
        <Button onClick={openCreate}>+ Ajouter</Button>
      </div>
      <DataTable data={items} columns={[{ key:'title', label:'Titre' }, { key:'date', label:'Date', render: i => String(i.date).split('T')[0] }, { key:'image_type', label:'Image' }]} onEdit={openEdit} onDelete={setDeleteTarget} />
      <Dialog open={creating} onOpenChange={v => { if (!v) { setCreating(false); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Nouvelle actualité</DialogTitle></DialogHeader><ActualiteForm /></DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={v => { if (!v) { setEditing(null); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Modifier l'actualité</DialogTitle></DialogHeader><ActualiteForm /></DialogContent>
      </Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer l'actualité" description={`Supprimer "${deleteTarget?.title}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
