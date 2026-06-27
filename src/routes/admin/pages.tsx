import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { toast } from 'sonner'
import { getPageVisibilityFn, setPageVisibilityFn, PAGES, type PageVisibility, type PageSlug } from '@/server/fns/pages'

export const Route = createFileRoute('/admin/pages')({
  loader: () => getPageVisibilityFn(),
  component: PagesAdmin,
})

function PagesAdmin() {
  const initialData = Route.useLoaderData()
  const [visibility, setVisibility] = useState<PageVisibility>(initialData)
  const [loading, setLoading] = useState<PageSlug | null>(null)

  async function toggle(slug: PageSlug, visible: boolean) {
    setLoading(slug)
    try {
      await setPageVisibilityFn({ data: { slug, visible } })
      setVisibility(prev => ({ ...prev, [slug]: visible }))
      toast.success(visible ? `"${PAGES.find(p => p.slug === slug)?.label}" affichée` : `"${PAGES.find(p => p.slug === slug)?.label}" masquée`)
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setLoading(null)
    }
  }

  const visibleCount = Object.values(visibility).filter(Boolean).length

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Visibilité des pages</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Activez ou désactivez chaque page dans la navigation et le footer.{' '}
          <span className="font-medium">{visibleCount}/{PAGES.length} pages visibles.</span>
        </p>
      </div>

      <div className="space-y-3">
        {PAGES.map(page => {
          const visible = visibility[page.slug]
          const isLoading = loading === page.slug
          return (
            <div
              key={page.slug}
              className={`flex items-center gap-4 p-4 rounded-xl border transition-all duration-200 ${
                visible
                  ? 'bg-card border-border'
                  : 'bg-muted/40 border-dashed border-muted-foreground/30'
              }`}
            >
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 transition-colors duration-200 ${
                visible ? 'bg-green-100 text-green-600' : 'bg-muted text-muted-foreground'
              }`}>
                {visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </div>

              <div className="flex-1 min-w-0">
                <div className={`font-semibold text-sm transition-colors duration-200 ${visible ? 'text-foreground' : 'text-muted-foreground line-through'}`}>
                  {page.label}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2">
                  <code className="text-xs bg-secondary px-1.5 py-0.5 rounded">{page.path}</code>
                  <span>{page.description}</span>
                </div>
              </div>

              <Switch
                checked={visible}
                disabled={isLoading}
                onCheckedChange={v => toggle(page.slug, v)}
                className={`data-[state=checked]:bg-green-500 data-[state=unchecked]:bg-input transition-all ${isLoading ? 'opacity-50' : ''}`}
              />
            </div>
          )
        })}
      </div>

      <p className="text-xs text-muted-foreground">
        Les pages masquées restent accessibles via leur URL directe — seule la navigation est affectée.
      </p>
    </div>
  )
}
