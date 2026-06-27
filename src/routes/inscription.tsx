// src/routes/inscription.tsx
import { createFileRoute, Link } from '@tanstack/react-router'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowRight } from 'lucide-react'
import { getTarifsFn } from '@/server/fns/tarifs'
import { PageHero } from './equipes'
import { usePageVisibility } from '@/context/page-visibility'

export const Route = createFileRoute('/inscription')({
  loader: () => getTarifsFn(),
  head: () => ({
    meta: [
      { title: "Inscription — Ibos Volley | Tarifs saison, rejoindre le club" },
      { name: "description", content: "Tarifs d'inscription par équipe à Ibos Volley (Ibos, 65420). Baby-volley, loisirs, compétition. Rejoignez le club !" },
      { name: "keywords", content: "inscription Ibos Volley, tarifs volley 65, rejoindre club volley Ibos, licence volley Hautes-Pyrénées" },
      { property: "og:title", content: "Inscription — Ibos Volley" },
      { property: "og:description", content: "Rejoignez Ibos Volley ! Tarifs d'inscription par équipe, du baby-volley à la compétition." },
      { property: "og:url", content: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/inscription` },
    ],
    links: [
      { rel: "canonical", href: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/inscription` },
    ],
  }),
  component: InscriptionPage,
})

function InscriptionPage() {
  const equipes = Route.useLoaderData()
  const visibility = usePageVisibility()
  const categories = [...new Set(equipes.map(e => e.category))]

  return (
    <div>
      <PageHero
        eyebrow="Inscription"
        title="Rejoignez le club"
        subtitle="Consultez les tarifs par équipe et contactez-nous pour vous inscrire."
      />

      <section className="container mx-auto px-4 py-16 max-w-4xl">
        {equipes.length === 0 ? (
          <p className="text-center text-muted-foreground py-16">
            Les tarifs seront bientôt disponibles. Contactez-nous pour plus d'informations.
          </p>
        ) : (
          <>
            {categories.map(cat => (
              <div key={cat} className="mb-10">
                <h2 className="font-display text-xl font-bold text-brand mb-4 pb-2 border-b border-border">
                  {cat}
                </h2>
                <Card className="border-0 shadow-card">
                  <CardContent className="p-0">
                    <div className="divide-y divide-border">
                      {equipes.filter(e => e.category === cat).map(e => (
                        <div key={e.id} className="flex items-center justify-between px-6 py-4">
                          <span className="font-medium text-foreground">{e.name}</span>
                          {e.price !== null
                            ? <span className="font-display text-lg font-bold text-accent-red">
                                {e.price.toLocaleString('fr-FR')} €
                              </span>
                            : <span className="text-sm text-muted-foreground italic">Nous contacter</span>}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            ))}

          </>
        )}
      </section>

      {/* CTA contact */}
      {visibility['contact'] && (
        <section className="bg-secondary py-14">
          <div className="container mx-auto px-4 text-center max-w-xl">
            <h2 className="font-display text-2xl font-bold text-brand mb-3">Une question ?</h2>
            <p className="text-muted-foreground mb-6">
              Pour vous inscrire ou obtenir plus d'informations, contactez-nous directement.
            </p>
            <Button asChild size="lg" className="bg-accent-red text-accent-red-foreground hover:bg-accent-red/90 shadow-glow">
              <Link to="/contact">Nous contacter <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </div>
        </section>
      )}
    </div>
  )
}
