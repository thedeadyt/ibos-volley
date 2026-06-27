import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toast } from 'sonner'
import { DataTable } from '@/components/admin/DataTable'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'
import { getUsersFn, createUserFn, updateUserFn, deleteUserFn, type AdminUser } from '@/server/fns/users'
import { getRolesFn, type Role } from '@/server/fns/roles'
import { getCurrentUserFn } from '@/server/fns/auth'

export const Route = createFileRoute('/admin/users')({
  beforeLoad: async () => {
    const me = await getCurrentUserFn()
    if (!me?.is_superadmin) throw redirect({ to: '/admin/dashboard' })
  },
  loader: async () => ({ users: await getUsersFn(), roles: await getRolesFn() }),
  component: UsersAdmin,
})

const createSchema = z.object({ username: z.string().min(3,'Min 3 caractères'), password: z.string().min(8,'Min 8 caractères'), email: z.string().email('Email invalide'), is_superadmin: z.boolean().default(false), roleIds: z.array(z.number()).default([]) })
const editSchema = createSchema.extend({ password: z.string().optional() })

function UsersAdmin() {
  const { users: initialUsers, roles } = Route.useLoaderData()
  const [items, setItems] = useState<AdminUser[]>(initialUsers)
  const [editing, setEditing] = useState<AdminUser | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null)
  const form = useForm<any>({ resolver: zodResolver(creating ? createSchema : editSchema) })
  const errors = form.formState.errors

  function openCreate() { form.reset({ username:'', password:'', email:'', is_superadmin: false, roleIds:[] }); setCreating(true) }
  function openEdit(item: AdminUser) { form.reset({ ...item, password: '' }); setEditing(item) }

  async function onSubmit(values: any) {
    try {
      if (editing) {
        await updateUserFn({ data: { ...values, id: editing.id } })
        setItems(prev => prev.map(i => i.id === editing.id ? { ...i, ...values } : i))
        toast.success('Utilisateur mis à jour')
        setEditing(null)
      } else {
        const { id } = await createUserFn({ data: values })
        setItems(prev => [...prev, { id, ...values, totp_enabled: false }])
        toast.success('Utilisateur créé')
        setCreating(false)
      }
    } catch (e: any) { toast.error(e.message) }
  }

  async function onDelete() {
    if (!deleteTarget) return
    try {
      await deleteUserFn({ data: { id: deleteTarget.id } })
      setItems(prev => prev.filter(i => i.id !== deleteTarget.id))
      toast.success('Supprimé')
      setDeleteTarget(null)
    } catch (e: any) { toast.error(e.message) }
  }

  const UserForm = () => (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
      <div>
        <Label>Nom d'utilisateur</Label><Input {...form.register('username')} />
        {errors.username && <p className="text-sm text-destructive mt-1">{errors.username.message as string}</p>}
      </div>
      <div>
        <Label>{editing ? 'Nouveau mot de passe (laisser vide pour ne pas changer)' : 'Mot de passe'}</Label>
        <Input type="password" {...form.register('password')} />
        {errors.password && <p className="text-sm text-destructive mt-1">{errors.password.message as string}</p>}
      </div>
      <div>
        <Label>Email</Label><Input type="email" {...form.register('email')} />
        {errors.email && <p className="text-sm text-destructive mt-1">{errors.email.message as string}</p>}
      </div>
      <div className="flex items-center gap-2">
        <Controller name="is_superadmin" control={form.control} render={({ field }) => <Checkbox checked={field.value} onCheckedChange={field.onChange} />} />
        <Label>Superadmin</Label>
      </div>
      <div>
        <Label className="mb-2 block">Rôles</Label>
        <div className="space-y-2">
          {roles.map((role: Role) => (
            <div key={role.id} className="flex items-center gap-2">
              <Controller name="roleIds" control={form.control} render={({ field }) => (
                <Checkbox
                  checked={field.value?.includes(role.id)}
                  onCheckedChange={checked => field.onChange(checked ? [...(field.value||[]), role.id] : field.value.filter((id: number) => id !== role.id))}
                />
              )} />
              <Label>{role.label}</Label>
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
        <h1 className="text-2xl font-bold">Utilisateurs</h1>
        <Button onClick={openCreate}>+ Ajouter</Button>
      </div>
      <DataTable
        data={items}
        columns={[
          { key:'username', label:'Nom' },
          { key:'email', label:'Email' },
          { key:'is_superadmin', label:'Rôle', render: i => i.is_superadmin ? <Badge>Superadmin</Badge> : <Badge variant="secondary">{i.roles.length} rôle(s)</Badge> },
        ]}
        onEdit={openEdit} onDelete={setDeleteTarget}
      />
      <Dialog open={creating} onOpenChange={v => { if (!v) { setCreating(false); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Nouvel utilisateur</DialogTitle></DialogHeader><UserForm /></DialogContent>
      </Dialog>
      <Dialog open={!!editing} onOpenChange={v => { if (!v) { setEditing(null); form.reset() } }}>
        <DialogContent><DialogHeader><DialogTitle>Modifier l'utilisateur</DialogTitle></DialogHeader><UserForm /></DialogContent>
      </Dialog>
      <ConfirmDialog open={!!deleteTarget} title="Supprimer l'utilisateur" description={`Supprimer "${deleteTarget?.username}" ?`} onConfirm={onDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
  )
}
