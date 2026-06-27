import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { getRolesFn, createRoleFn, updateRoleFn, deleteRoleFn, type Role } from '@/server/fns/roles'
import { getCurrentUserFn } from '@/server/fns/auth'

export const Route = createFileRoute('/admin/roles')({
  beforeLoad: async () => {
    const me = await getCurrentUserFn()
    if (!me?.is_superadmin) throw redirect({ to: '/admin/dashboard' })
  },
  loader: () => getRolesFn(),
  component: RolesAdmin,
})

const schema = z.object({
  name: z.string().min(1,'Requis').regex(/^[a-z_]+$/, 'Minuscules et _ uniquement'),
  label: z.string().min(1,'Requis'),
  can_equipes: z.boolean(), can_boutique: z.boolean(), can_alune: z.boolean(),
  can_actualites: z.boolean(), can_partenaires: z.boolean(),
})

const PERMS: { key: keyof z.infer<typeof schema>; label: string }[] = [
  { key: 'can_equipes', label: 'Équipes' },
  { key: 'can_boutique', label: 'Boutique' },
  { key: 'can_alune', label: 'À la une' },
  { key: 'can_actualites', label: 'Actualités' },
  { key: 'can_partenaires', label: 'Partenaires' },
]

function RolesAdmin() {
  const initialData = Route.useLoaderData()
  const [items, setItems] = useState<Role[]>(initialData)
  const [editing, setEditing] = useState<Role | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null)
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const errors = form.formState.errors

  function openCreate() { form.reset({ name:'', label:'', can_equipes:false, can_boutique:false, can_alune:false, can_actualites:false, can_partenaires:false }); setCreating(true) }
  function openEdit(item: Role) { form.reset(item); setEditing(item) }

  async function onSubmit(values: z.infer<typeof schema>) {
    try {
      if (editing) {
        await updateRoleFn({ data: { ...values, id: editing.id } })
        setItems(prev => prev.map(i => i.id === editing.id ? { ...i, ...values } : i))
        toast.success('Rôle mis à jour')
        setEditing(null)
      } else {
        const { id } = await createRoleFn({ data: values })
        setItems(prev => [...prev, { id, ...values }])
        toast.success('Rôle créé')
        setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteRoleFn({ data: { id: deleteTarget.id } })
      setItems(prev => prev.filter(i => i.id !== deleteTarget.id))
      toast.success('Supprimé')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const RoleForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <div>
        <Label>Identifiant (slug)</Label><Input {...form.register('name')} placeholder="responsable_equipes" />
        {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
      </div>
      <div>
        <Label>Nom affiché</Label><Input {...form.register('label')} placeholder="Responsable équipes" />
        {errors.label && <p className="text-sm text-destructive mt-1">{errors.label.message}</p>}
      </div>
      <div>
        <Label className="mb-2 block">Permissions</Label>
        <div className="grid grid-cols-2 gap-2">
          {PERMS.map(p => (
            <div key={p.key} className="flex items-center gap-2">
              <Controller name={p.key} control={form.control} render={({ field }) => <Checkbox checked={Boolean(field.value)} onCheckedChange={field.onChange} />} />
              <Label>{p.label}</Label>
            </div>
          ))}
        </div>
      </div>
      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>{editing ? 'Mettre à jour' : 'Créer'}</Button>
    </form>
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Rôles</h1>
        <Button onClick={openCreate}>+ Ajouter</Button>
      </div>
      <DataTable
        data={items}
        columns={[
          { key:'label', label:'Nom' },
          { key:'name', label:'Slug' },
          { key:'can_equipes', label:'Permissions', render: i => {
            const perms = ['can_equipes','can_boutique','can_alune','can_actualites','can_partenaires'] as const
            const active = perms.filter(p => i[p])
            return active.length ? active.map(p => p.replace('can_','')).join(', ') : 'Aucune'
          }},
        ]}
        onEdit={openEdit} onDelete={setDeleteTarget}
      />
      <Dialog open={creating} onOpenChange={v => { if (!v) { setCreating(false); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Nouveau rôle</DialogTitle></DialogHeader><RoleForm /></DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={v => { if (!v) { setEditing(null); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Modifier le rôle</DialogTitle></DialogHeader><RoleForm /></DialogContent>
      </Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer le rôle" description={`Supprimer "${deleteTarget?.label}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
