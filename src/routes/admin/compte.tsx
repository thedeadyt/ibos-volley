import { createFileRoute } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { toast } from 'sonner'
import { updateAccountFn, resetTotpFn } from '@/server/fns/users'
import { ConfirmDialog } from '@/components/admin/ConfirmDialog'

export const Route = createFileRoute('/admin/compte')({
  component: ComptePage,
})

const infoSchema = z.object({
  username: z.string().min(3, 'Min 3 caractères'),
  email: z.string().email('Email invalide'),
  currentPassword: z.string().min(1, 'Requis'),
  newPassword: z.string().min(8, 'Min 8 caractères').optional().or(z.literal('')),
})

function ComptePage() {
  const { user } = Route.useRouteContext() as any
  const [confirmReset, setConfirmReset] = useState(false)
  const [resetPassword, setResetPassword] = useState('')

  const form = useForm<z.infer<typeof infoSchema>>({
    resolver: zodResolver(infoSchema),
    defaultValues: { username: user?.username ?? '', email: user?.email ?? '', currentPassword: '', newPassword: '' },
  })
  const errors = form.formState.errors

  async function onSubmit(values: z.infer<typeof infoSchema>) {
    try {
      await updateAccountFn({ data: { ...values, newPassword: values.newPassword || undefined } })
      toast.success('Compte mis à jour')
      form.reset({ ...values, currentPassword: '', newPassword: '' })
    } catch (e: any) { toast.error(e.message) }
  }

  async function onResetTotp() {
    try {
      await resetTotpFn({ data: { currentPassword: resetPassword } })
      toast.success('TOTP réinitialisé — reconnectez-vous pour reconfigurer')
      setConfirmReset(false)
      setResetPassword('')
    } catch (e: any) {
      toast.error(e.message)
      setConfirmReset(false)
    }
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Mon compte</h1>
        <p className="text-gray-500 mt-1">Modifiez vos informations personnelles.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Informations</CardTitle>
          <CardDescription>Nom d'utilisateur, email et mot de passe</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label>Nom d'utilisateur</Label>
              <Input {...form.register('username')} />
              {errors.username && <p className="text-sm text-destructive mt-1">{errors.username.message}</p>}
            </div>
            <div>
              <Label>Email</Label>
              <Input type="email" {...form.register('email')} />
              {errors.email && <p className="text-sm text-destructive mt-1">{errors.email.message}</p>}
            </div>
            <div className="border-t pt-4">
              <Label>Mot de passe actuel <span className="text-destructive">*</span></Label>
              <Input type="password" {...form.register('currentPassword')} />
              {errors.currentPassword && <p className="text-sm text-destructive mt-1">{errors.currentPassword.message}</p>}
            </div>
            <div>
              <Label>Nouveau mot de passe <span className="text-gray-400 text-xs">(laisser vide pour ne pas changer)</span></Label>
              <Input type="password" {...form.register('newPassword')} />
              {errors.newPassword && <p className="text-sm text-destructive mt-1">{errors.newPassword.message}</p>}
            </div>
            <Button type="submit" disabled={form.formState.isSubmitting}>Enregistrer</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Double authentification (TOTP)</CardTitle>
          <CardDescription>Réinitialisez votre authenticator si vous avez perdu l'accès.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-gray-600">
            Statut : <span className="font-medium">{user?.totp_enabled ? '✅ Activé' : '⚠️ Non configuré'}</span>
          </p>
          <div className="space-y-2">
            <Label>Mot de passe actuel pour confirmer</Label>
            <Input type="password" value={resetPassword} onChange={e => setResetPassword(e.target.value)} />
          </div>
          <Button variant="destructive" onClick={() => setConfirmReset(true)} disabled={!resetPassword}>
            Réinitialiser le TOTP
          </Button>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmReset}
        title="Réinitialiser le TOTP ?"
        description="Votre authenticator sera désactivé. Vous devrez le reconfigurer à la prochaine connexion."
        onConfirm={onResetTotp}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  )
}
