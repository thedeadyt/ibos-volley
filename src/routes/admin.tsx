import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { useLocation } from '@tanstack/react-router'
import { Sidebar } from '@/components/admin/Sidebar'
import { getCurrentUserFn } from '@/server/fns/auth'

export const Route = createFileRoute('/admin')({
  beforeLoad: async ({ location }) => {
    const pub = ['/admin/login', '/admin/setup']
    if (pub.some(p => location.pathname.startsWith(p))) return { user: null }
    const user = await getCurrentUserFn()
    if (!user) throw redirect({ to: '/admin/login' })
    return { user }
  },
  component: AdminLayout,
})

function AdminLayout() {
  const { user } = Route.useRouteContext()
  const location = useLocation()
  const publicPaths = ['/admin/login', '/admin/setup']

  if (!user || publicPaths.some(p => location.pathname.startsWith(p))) {
    return <Outlet />
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar user={user} />
      <main className="flex-1 p-8 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
