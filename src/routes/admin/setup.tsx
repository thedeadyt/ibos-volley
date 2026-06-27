import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { useState } from 'react'
import { setupAdminFn } from '@/server/fns/setup'

export const Route = createFileRoute('/admin/setup')({ component: SetupPage })

const schema = z.object({ token: z.string().min(1), username: z.string().min(3), password: z.string().min(8), email: z.string().email() })

function SetupPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const form = useForm({ resolver: zodResolver(schema) })

  async function onSubmit(values: z.infer<typeof schema>) {
    setLoading(true)
    try {
      await setupAdminFn({ data: values })
      toast.success('Superadmin créé, vous pouvez vous connecter')
      router.navigate({ to: '/admin/login' })
    } catch (e: any) {
      toast.error(e.message)
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <Card className="w-full max-w-md">
        <CardHeader><CardTitle>Initialisation du back office</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div><Label>Token de setup</Label><Input type="password" {...form.register('token')} /></div>
            <div><Label>Nom d'utilisateur</Label><Input {...form.register('username')} /></div>
            <div><Label>Mot de passe</Label><Input type="password" {...form.register('password')} /></div>
            <div><Label>Email</Label><Input type="email" {...form.register('email')} /></div>
            <Button type="submit" className="w-full" disabled={loading}>Créer le superadmin</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
