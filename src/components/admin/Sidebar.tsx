import { Link, useLocation, useRouter } from '@tanstack/react-router'
import { LayoutDashboard, Users, UserCog, Shield, ShoppingBag, Newspaper, Star, Handshake, Tags, BadgeEuro, LogOut, UserCircle, PanelLeftClose, MapPin, ListFilter, Settings, ContactRound, Home } from 'lucide-react'
import { logoutFn } from '@/server/fns/auth'

type Permissions = { can_equipes: boolean; can_boutique: boolean; can_alune: boolean; can_actualites: boolean; can_partenaires: boolean; can_users: boolean; can_roles: boolean }
type User = { username: string; is_superadmin: boolean; permissions: Permissions }

export function Sidebar({ user }: { user: User }) {
  const location = useLocation()
  const router = useRouter()

  const links = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, always: true },
    { to: '/admin/accueil', label: 'Accueil', icon: Home, show: user.is_superadmin },
    { to: '/admin/equipes', label: 'Équipes', icon: Users, show: user.permissions.can_equipes },
    { to: '/admin/categories-equipe', label: 'Catégories', icon: ListFilter, show: user.permissions.can_equipes },
    { to: '/admin/lieux', label: 'Gymnases', icon: MapPin, show: user.permissions.can_equipes },
    { to: '/admin/tarifs', label: 'Tarifs', icon: BadgeEuro, show: user.permissions.can_equipes },
    { to: '/admin/boutique', label: 'Boutique', icon: ShoppingBag, show: user.permissions.can_boutique },
    { to: '/admin/a-la-une', label: 'À la une', icon: Star, show: user.permissions.can_alune },
    { to: '/admin/actualites', label: 'Actualités', icon: Newspaper, show: user.permissions.can_actualites },
    { to: '/admin/partenaires', label: 'Partenaires', icon: Handshake, show: user.permissions.can_partenaires },
    { to: '/admin/offres-partenariat', label: 'Offres partenariat', icon: Tags, show: user.permissions.can_partenaires },
    { to: '/admin/contact-infos', label: 'Infos contact', icon: ContactRound, show: user.is_superadmin },
    { to: '/admin/pages', label: 'Pages', icon: PanelLeftClose, show: user.is_superadmin },
    { to: '/admin/users', label: 'Utilisateurs', icon: UserCog, show: user.is_superadmin },
    { to: '/admin/roles', label: 'Rôles', icon: Shield, show: user.is_superadmin },
    { to: '/admin/reglages', label: 'Réglages', icon: Settings, show: user.is_superadmin },
  ]

  async function handleLogout() {
    await logoutFn()
    router.navigate({ to: '/admin/login' })
  }

  return (
    <aside className="w-64 bg-gray-900 text-white flex flex-col min-h-screen sticky top-0 h-screen">
      <div className="p-6 border-b border-gray-700">
        <p className="text-xs text-gray-400 uppercase tracking-wider">Ibos Volley</p>
        <p className="font-bold text-lg">Back Office</p>
      </div>
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.filter(l => l.always || l.show).map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to
          return (
            <Link key={to} to={to}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${active ? 'bg-brand text-white' : 'text-gray-300 hover:bg-gray-800'}`}>
              <Icon size={16} />
              {label}
            </Link>
          )
        })}
      </nav>
      <div className="p-4 border-t border-gray-700 space-y-2">
        <Link to="/admin/compte"
          className={`flex items-center gap-2 text-sm transition-colors ${location.pathname === '/admin/compte' ? 'text-white' : 'text-gray-300 hover:text-white'}`}>
          <UserCircle size={16} />
          <span className="truncate">{user.username}</span>
        </Link>
        <button onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
          <LogOut size={16} /> Déconnexion
        </button>
      </div>
    </aside>
  )
}
