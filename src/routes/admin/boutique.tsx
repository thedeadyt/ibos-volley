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
import { getProduitsFn, createProduitFn, updateProduitFn, deleteProduitFn, type Produit } from '@/server/fns/boutique'

const schema = z.object({ name: z.string().min(1,'Requis'), price: z.coerce.number().positive('Prix invalide'), description: z.string() })

export const Route = createFileRoute('/admin/boutique')({
  loader: () => getProduitsFn(),
  component: BoutiqueAdmin,
})

function BoutiqueAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<Produit[]>(initialData)
  const [editing, setEditing] = useState<Produit | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Produit | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)

  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const errors = form.formState.errors

  function openCreate() { form.reset({ name:'', price: 0, description:'' }); setImageUrl(null); setCreating(true) }
  function openEdit(item: Produit) { form.reset(item); setImageUrl(item.image_url || null); setEditing(item) }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updateProduitFn({ data: { ...values, id: editing.id, image_url: imageUrl || '' } })
        setItems(prev => prev.map(i => i.id === editing.id ? { ...i, ...values, image_url: imageUrl || '' } : i))
        toast.success('Produit mis à jour')
        setEditing(null)
      } else {
        const { id } = await createProduitFn({ data: { ...values, image_url: imageUrl || '' } })
        setItems(prev => [...prev, { id, ...values, image_url: imageUrl || '' }])
        toast.success('Produit créé')
        setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteProduitFn({ data: { id: deleteTarget.id } })
      setItems(prev => prev.filter(i => i.id !== deleteTarget.id))
      toast.success('Produit supprimé')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const ProduitForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <ImageUpload value={imageUrl} onChange={setImageUrl} />
      <div>
        <Label>Nom</Label><Input {...form.register('name')} />
        {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
      </div>
      <div>
        <Label>Prix (€)</Label><Input type="number" step="0.01" {...form.register('price')} />
        {errors.price && <p className="text-sm text-destructive mt-1">{errors.price.message}</p>}
      </div>
      <div><Label>Description</Label><Textarea {...form.register('description')} /></div>
      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Boutique</h1>
        <Button onClick={openCreate}>+ Ajouter</Button>
      </div>
      <DataTable data={items} columns={[{ key:'name', label:'Nom' }, { key:'price', label:'Prix', render: i => `${i.price} €` }, { key:'description', label:'Description' }]} onEdit={openEdit} onDelete={setDeleteTarget} />
      <Dialog open={creating} onOpenChange={v => { if (!v) { setCreating(false); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Nouveau produit</DialogTitle></DialogHeader><ProduitForm /></DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={v => { if (!v) { setEditing(null); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Modifier le produit</DialogTitle></DialogHeader><ProduitForm /></DialogContent>
      </Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer le produit" description={`Supprimer "${deleteTarget?.name}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
