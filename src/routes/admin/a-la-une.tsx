import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { getAlaUneFn, createAlaUneFn, updateAlaUneFn, deleteAlaUneFn, type AlaUne } from '@/server/fns/alune'

const schema = z.object({ tag: z.string(), title: z.string().min(1,'Requis'), subtitle: z.string(), color: z.enum(['red','blue']) })

export const Route = createFileRoute('/admin/a-la-une')({
  loader: () => getAlaUneFn(),
  component: AlaUneAdmin,
})

function AlaUneAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<AlaUne[]>(initialData)
  const [editing, setEditing] = useState<AlaUne | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AlaUne | null>(null)

  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const errors = form.formState.errors

  function openCreate() { form.reset({ tag:'', title:'', subtitle:'', color:'blue' }); setCreating(true) }
  function openEdit(item: AlaUne) { form.reset(item); setEditing(item) }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updateAlaUneFn({ data: { ...values, id: editing.id } })
        setItems(prev => prev.map(i => i.id === editing.id ? { ...i, ...values } : i))
        toast.success('Mis à jour')
        setEditing(null)
      } else {
        const { id } = await createAlaUneFn({ data: values })
        setItems(prev => [...prev, { id, ...values }])
        toast.success('Créé')
        setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteAlaUneFn({ data: { id: deleteTarget.id } })
      setItems(prev => prev.filter(i => i.id !== deleteTarget.id))
      toast.success('Supprimé')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const AlaUneForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <div><Label>Tag</Label><Input {...form.register('tag')} /></div>
      <div>
        <Label>Titre</Label><Input {...form.register('title')} />
        {errors.title && <p className="text-sm text-destructive mt-1">{errors.title.message}</p>}
      </div>
      <div><Label>Sous-titre</Label><Input {...form.register('subtitle')} /></div>
      <div>
        <Label>Couleur</Label>
        <Select defaultValue={form.getValues('color')} onValueChange={v => form.setValue('color', v as 'red'|'blue')}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="blue">Bleu</SelectItem>
            <SelectItem value="red">Rouge</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">À la une</h1>
        <Button onClick={openCreate}>+ Ajouter</Button>
      </div>
      <DataTable data={items} columns={[{ key:'tag', label:'Tag' }, { key:'title', label:'Titre' }, { key:'color', label:'Couleur' }]} onEdit={openEdit} onDelete={setDeleteTarget} />
      <Dialog open={creating} onOpenChange={v => { if (!v) { setCreating(false); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Nouvel élément</DialogTitle></DialogHeader><AlaUneForm /></DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={v => { if (!v) { setEditing(null); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Modifier l'élément</DialogTitle></DialogHeader><AlaUneForm /></DialogContent>
      </Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer" description={`Supprimer "${deleteTarget?.title}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
