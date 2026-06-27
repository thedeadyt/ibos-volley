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
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import {
  getOffresPartenariatFn,
  createOffrePartenariatFn,
  updateOffrePartenariatFn,
  deleteOffrePartenariatFn,
  type OffrePartenariat,
} from '@/server/fns/offres-partenariat'

const schema = z.object({
  name: z.string().min(1, 'Requis'),
  description: z.string(),
  price: z.preprocess(v => (v === '' || v === null ? null : Number(v)), z.number().positive().nullable()),
  highlighted: z.boolean().default(false),
  sort_order: z.preprocess(v => Number(v) || 0, z.number()),
})

export const Route = createFileRoute('/admin/offres-partenariat')({
  loader: () => getOffresPartenariatFn(),
  component: OffresPartenariatAdmin,
})

function OffresPartenariatAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<OffrePartenariat[]>(initialData)
  const [editing, setEditing] = useState<OffrePartenariat | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<OffrePartenariat | null>(null)

  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const errors = form.formState.errors

  function openCreate() {
    form.reset({ name: '', description: '', price: null, highlighted: false, sort_order: 0 })
    setCreating(true)
  }

  function openEdit(item: OffrePartenariat) {
    form.reset({ ...item, price: item.price ?? null })
    setEditing(item)
  }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updateOffrePartenariatFn({ data: { ...values, id: editing.id } })
        setItems(prev => prev.map(i => i.id === editing.id ? { ...i, ...values } as OffrePartenariat : i))
        toast.success('Mis à jour')
        setEditing(null)
      } else {
        const { id } = await createOffrePartenariatFn({ data: values })
        setItems(prev => [...prev, { id, ...values } as OffrePartenariat])
        toast.success('Créé')
        setCreating(false)
      }
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteOffrePartenariatFn({ data: { id: deleteTarget.id } })
      setItems(prev => prev.filter(i => i.id !== deleteTarget.id))
      toast.success('Supprimé')
      setDeleteTarget(null)
    } catch (e: any) {
      toast.error(e.message)
    }
  }

  const OffreForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label>Nom de l'offre</Label>
        <Input {...form.register('name')} placeholder="ex: Panneau à la saison" />
        {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
      </div>
      <div>
        <Label>Description</Label>
        <Textarea {...form.register('description')} rows={3} />
      </div>
      <div>
        <Label>Prix (€) — laisser vide pour don libre</Label>
        <Input {...form.register('price')} type="number" step="0.01" placeholder="ex: 400" />
        {errors.price && <p className="text-sm text-destructive mt-1">{errors.price.message}</p>}
      </div>
      <div>
        <Label>Ordre d'affichage</Label>
        <Input {...form.register('sort_order')} type="number" />
      </div>
      <div className="flex items-center gap-3">
        <Switch
          checked={form.watch('highlighted')}
          onCheckedChange={v => form.setValue('highlighted', v)}
          id="highlighted"
        />
        <Label htmlFor="highlighted">Offre mise en avant (recommandée)</Label>
      </div>
      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
        {editing ? 'Mettre à jour' : 'Créer'}
      </Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Offres partenariat</h1>
          <p className="text-sm text-muted-foreground mt-1">Les formules affichées sur la page Partenaires du site</p>
        </div>
        <Button onClick={openCreate}>+ Ajouter</Button>
      </div>
      <DataTable
        data={items}
        columns={[
          { key: 'name', label: 'Nom' },
          { key: 'price', label: 'Prix (€)' },
          { key: 'description', label: 'Description' },
        ]}
        onEdit={openEdit}
        onDelete={setDeleteTarget}
      />
      <Dialog open={creating} onOpenChange={v => { if (!v) { setCreating(false); form.reset() } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Nouvelle offre</DialogTitle></DialogHeader>
          <OffreForm />
        </DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={v => { if (!v) { setEditing(null); form.reset() } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Modifier l'offre</DialogTitle></DialogHeader>
          <OffreForm />
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!deleteTarget}
        title="Supprimer l'offre"
        description={`Supprimer "${deleteTarget?.name}" ?`}
        onConfirm={onDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
