import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toast } from 'sonner'
import { loginFn } from '@/server/fns/auth'

export const Route = createFileRoute('/admin/login')({ component: LoginPage })

function LoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  const form = useForm({
    resolver: zodResolver(z.object({ username: z.string().min(1), password: z.string().min(1) })),
  })

  async function onSubmit(values: { username: string; password: string }) {
    setLoading(true)
    try {
      await loginFn({ data: values })
      router.navigate({ to: '/admin/dashboard' })
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <Card className="w-full max-w-md">
        <CardHeader><CardTitle className="text-center">Administration Ibos Volley</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div><Label>Nom d'utilisateur</Label><Input {...form.register('username')} /></div>
            <div><Label>Mot de passe</Label><Input type="password" {...form.register('password')} /></div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Connexion…' : 'Se connecter'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
