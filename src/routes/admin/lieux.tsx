import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { getLieuxFn, createLieuFn, updateLieuFn, deleteLieuFn, type Lieu } from '@/server/fns/lieux'

const schema = z.object({
  name: z.string().min(1, 'Requis'),
  address: z.string().min(1, 'Requis'),
  sort_order: z.coerce.number().default(0),
})

export const Route = createFileRoute('/admin/lieux')({
  loader: () => getLieuxFn(),
  component: LieuxAdmin,
})

function LieuxAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<Lieu[]>(initialData)
  const [editing, setEditing] = useState<Lieu | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Lieu | null>(null)

  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const errors = form.formState.errors

  function openCreate() {
    form.reset({ name: '', address: '', sort_order: items.length })
    setCreating(true)
  }

  function openEdit(item: Lieu) {
    form.reset({ name: item.name, address: item.address, sort_order: item.sort_order })
    setEditing(item)
  }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updateLieuFn({ data: { ...values, id: editing.id } })
        setItems(prev => prev.map(i => i.id === editing.id ? { ...i, ...values } : i))
        toast.success('Lieu mis à jour')
        setEditing(null)
      } else {
        const { id } = await createLieuFn({ data: values })
        setItems(prev => [...prev, { id, ...values }])
        toast.success('Lieu créé')
        setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteLieuFn({ data: { id: deleteTarget.id } })
      setItems(prev => prev.filter(i => i.id !== deleteTarget.id))
      toast.success('Lieu supprimé')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const LieuForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div>
        <Label>Nom du gymnase</Label>
        <Input {...form.register('name')} placeholder="Gymnase Pierre Comet" />
        {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
      </div>
      <div>
        <Label>Adresse complète</Label>
        <Input {...form.register('address')} placeholder="12 Rue de la Halle, 65420 Ibos" />
        {errors.address && <p className="text-sm text-destructive mt-1">{errors.address.message}</p>}
        <p className="text-xs text-muted-foreground mt-1">La carte et l'itinéraire sont générés automatiquement depuis l'adresse.</p>
      </div>
      <div>
        <Label>Ordre d'affichage</Label>
        <Input type="number" {...form.register('sort_order')} className="w-24" />
      </div>
      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
        {editing ? 'Mettre à jour' : 'Créer'}
      </Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Gymnases / Lieux</h1>
        <Button onClick={openCreate}>+ Ajouter</Button>
      </div>
      <DataTable
        data={items}
        columns={[
          { key: 'name', label: 'Nom' },
          { key: 'address', label: 'Adresse' },
          { key: 'sort_order', label: 'Ordre' },
        ]}
        onEdit={openEdit}
        onDelete={setDeleteTarget}
      />
      <Dialog open={creating} onOpenChange={v => { if (!v) { setCreating(false); form.reset() } }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Nouveau lieu</DialogTitle></DialogHeader>
          <LieuForm />
        </DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={v => { if (!v) { setEditing(null); form.reset() } }}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Modifier le lieu</DialogTitle></DialogHeader>
          <LieuForm />
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!deleteTarget}
        title="Supprimer le lieu"
        description={`Supprimer "${deleteTarget?.name}" ?`}
        onConfirm={onDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
