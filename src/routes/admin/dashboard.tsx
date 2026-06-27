import { createFileRoute, Link } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getDb } from '@/server/db'
import type { RowDataPacket } from 'mysql2'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Users, ShoppingBag, Star, Newspaper, Handshake, ArrowRight, Shield } from 'lucide-react'

const getStatsFn = createServerFn({ method: 'GET' }).handler(async () => {
  const db = getDb()
  const counts = await Promise.all([
    db.execute<RowDataPacket[]>('SELECT COUNT(*) as c FROM equipes'),
    db.execute<RowDataPacket[]>('SELECT COUNT(*) as c FROM produits'),
    db.execute<RowDataPacket[]>('SELECT COUNT(*) as c FROM a_la_une'),
    db.execute<RowDataPacket[]>('SELECT COUNT(*) as c FROM actualites'),
    db.execute<RowDataPacket[]>('SELECT COUNT(*) as c FROM partenaires'),
    db.execute<RowDataPacket[]>('SELECT COUNT(*) as c FROM admin_users'),
  ])
  return {
    equipes: Number((counts[0][0] as any)[0].c),
    produits: Number((counts[1][0] as any)[0].c),
    alune: Number((counts[2][0] as any)[0].c),
    actualites: Number((counts[3][0] as any)[0].c),
    partenaires: Number((counts[4][0] as any)[0].c),
    users: Number((counts[5][0] as any)[0].c),
  }
})

export const Route = createFileRoute('/admin/dashboard')({
  loader: async () => getStatsFn(),
  component: DashboardPage,
})

function DashboardPage() {
  const stats = Route.useLoaderData()
  const { user } = Route.useRouteContext() as any

  const sections = [
    { label: 'Équipes', value: stats.equipes, icon: Users, to: '/admin/equipes', color: 'bg-blue-500', show: user?.permissions?.can_equipes || user?.is_superadmin },
    { label: 'Boutique', value: stats.produits, icon: ShoppingBag, to: '/admin/boutique', color: 'bg-green-500', show: user?.permissions?.can_boutique || user?.is_superadmin },
    { label: 'À la une', value: stats.alune, icon: Star, to: '/admin/a-la-une', color: 'bg-yellow-500', show: user?.permissions?.can_alune || user?.is_superadmin },
    { label: 'Actualités', value: stats.actualites, icon: Newspaper, to: '/admin/actualites', color: 'bg-purple-500', show: user?.permissions?.can_actualites || user?.is_superadmin },
    { label: 'Partenaires', value: stats.partenaires, icon: Handshake, to: '/admin/partenaires', color: 'bg-orange-500', show: user?.permissions?.can_partenaires || user?.is_superadmin },
    { label: 'Utilisateurs', value: stats.users, icon: Shield, to: '/admin/users', color: 'bg-red-500', show: user?.is_superadmin },
  ]

  const visible = sections.filter(s => s.show)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Bonjour, {user?.username} 👋</h1>
        <p className="text-gray-500 mt-1">Voici un résumé du contenu de votre site.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {visible.map(({ label, value, icon: Icon, to, color }) => (
          <Link key={to} to={to}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer group">
              <CardContent className="p-6 flex items-center gap-4">
                <div className={`${color} rounded-xl p-3 text-white shrink-0`}>
                  <Icon size={22} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-500">{label}</p>
                  <p className="text-2xl font-bold text-gray-900">{value}</p>
                </div>
                <ArrowRight size={16} className="text-gray-300 group-hover:text-gray-600 transition-colors" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-700 mb-3">Accès rapide</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {visible.map(({ label, icon: Icon, to, color }) => (
            <Link key={to} to={to}
              className="flex items-center gap-3 p-4 bg-white rounded-xl border border-gray-100 hover:border-gray-300 hover:shadow-sm transition-all text-sm font-medium text-gray-700">
              <div className={`${color} rounded-lg p-2 text-white`}><Icon size={14} /></div>
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
