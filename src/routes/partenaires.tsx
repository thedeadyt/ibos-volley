import { createFileRoute, Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, CheckCircle2, Star, ArrowRight, Percent } from "lucide-react";
import { getPartenairesFn } from "@/server/fns/partenaires";
import { getOffresPartenariatFn } from "@/server/fns/offres-partenariat";
import { PageHero } from "./equipes";
import { usePageVisibility } from "@/context/page-visibility";
import { useSiteSettings } from "@/context/site-settings";

export const Route = createFileRoute("/partenaires")({
  loader: async () => {
    const [partners, offres] = await Promise.all([getPartenairesFn(), getOffresPartenariatFn()])
    return { partners, offres }
  },
  head: () => ({
    meta: [
      { title: "Devenir partenaire — Ibos Volley | Sponsoring volley-ball 65" },
      { name: "description", content: "Devenez partenaire d'Ibos Volley (Ibos, 65420) : panneau publicitaire, flocage maillots, don libre. Déduction fiscale 60% (loi Coluche). Visibilité départementale et régionale." },
      { name: "keywords", content: "partenaire volley Ibos, sponsor club sportif Hautes-Pyrénées, mécénat sport 65, partenariat Ibos Volley, déduction fiscale club sportif, panneau publicitaire volley" },
      { property: "og:title", content: "Devenir partenaire — Ibos Volley" },
      { property: "og:description", content: "Sponsorisez Ibos Volley : visibilité locale et régionale, déduction fiscale 60%. Club de 145 licenciés à Ibos (65)." },
      { property: "og:url", content: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/partenaires` },
    ],
    links: [
      { rel: "canonical", href: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/partenaires` },
    ],
  }),
  component: PartenairesPage,
});

function PartenairesPage() {
  const { partners, offres } = Route.useLoaderData()
  const visibility = usePageVisibility()
  const settings = useSiteSettings()

  return (
    <div>
      <PageHero
        eyebrow="Partenaires"
        title="Ils nous font confiance"
        subtitle="Sans nos partenaires, rien ne serait possible. Découvrez celles et ceux qui rendent l'aventure Ibos Volley possible."
      />

      {/* Partenaires actuels */}
      {partners.length > 0 && (
        <section className="container mx-auto px-4 py-16">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
            {partners.map((p) => (
              <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className="group">
                <Card className="h-full border-0 shadow-card hover:shadow-elegant transition-smooth hover:-translate-y-1 overflow-hidden">
                  <div className="aspect-[16/9] bg-gradient-brand flex items-center justify-center p-8 overflow-hidden">
                    {p.image_url
                      ? <img src={p.image_url} alt={p.name} className="w-full h-full object-contain" />
                      : <span className="font-display text-2xl md:text-3xl font-bold text-brand-foreground text-center">{p.name}</span>}
                  </div>
                  <CardContent className="p-6">
                    <h3 className="font-display text-lg font-semibold text-brand mb-2 flex items-center gap-2">
                      {p.name}
                      <ExternalLink className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-smooth" />
                    </h3>
                    <p className="text-sm text-muted-foreground">{p.description}</p>
                  </CardContent>
                </Card>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Avantages */}
      <section className="bg-secondary py-16">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-12">
            <div className="text-xs font-bold uppercase tracking-widest text-accent-red mb-2">Partenariat</div>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-brand">Les avantages</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-8">
            <Card className="border-0 shadow-card">
              <CardContent className="p-8">
                <h3 className="font-display text-xl font-bold text-brand mb-5 flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-red/10 text-accent-red">Pour vous</span>
                </h3>
                <ul className="space-y-3">
                  {[
                    "Associer l'image de votre entreprise au sport féminin, masculin et dans le sport pour tous",
                    "Communiquer au niveau départemental et régional (Occitanie et Nouvelle Aquitaine)",
                    "Visuel sur les pages Facebook et Instagram du club",
                  ].map((item) => (
                    <li key={item} className="flex gap-3 text-sm text-foreground/80">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-accent-red mt-0.5" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-card">
              <CardContent className="p-8">
                <h3 className="font-display text-xl font-bold text-brand mb-5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand">Pour nous</span>
                </h3>
                <ul className="space-y-3">
                  {[
                    "Maintenir nos équipements",
                    "Répondre aux exigences financières et sportives de nos équipes séniors",
                    "Former des jeunes de plus en plus nombreux",
                  ].map((item) => (
                    <li key={item} className="flex gap-3 text-sm text-foreground/80">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-brand mt-0.5" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Offres */}
      {offres.length > 0 && (
        <section className="container mx-auto px-4 py-16 max-w-6xl">
          <div className="text-center mb-12">
            <div className="text-xs font-bold uppercase tracking-widest text-accent-red mb-2">Communication visuelle</div>
            <h2 className="font-display text-3xl md:text-4xl font-bold text-brand">Nos formules</h2>
            <p className="text-muted-foreground mt-3 max-w-xl mx-auto">Choisissez la formule qui correspond à votre budget et à vos objectifs de communication.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {offres.map((offre) => (
              <Card key={offre.id} className={`relative border-0 overflow-hidden transition-smooth hover:-translate-y-1 ${!!offre.highlighted ? "shadow-glow ring-2 ring-accent-red" : "shadow-card hover:shadow-elegant"}`}>
                {!!offre.highlighted && (
                  <div className="absolute top-3 right-3">
                    <Badge className="bg-accent-red text-accent-red-foreground border-0 flex items-center gap-1">
                      <Star className="h-3 w-3" /> Recommandé
                    </Badge>
                  </div>
                )}
                <div className={`h-1.5 ${!!offre.highlighted ? "bg-accent-red" : "bg-brand"}`} />
                <CardContent className="p-6">
                  <h3 className="font-display text-lg font-bold text-brand mb-3 leading-tight pr-6">{offre.name}</h3>
                  {offre.price !== null
                    ? <p className="font-display text-4xl font-bold text-accent-red mb-4">{offre.price.toLocaleString('fr-FR')} €</p>
                    : <p className="text-sm text-muted-foreground italic mb-4">Don libre (minimum 50 €)</p>}
                  <p className="text-sm text-muted-foreground leading-relaxed">{offre.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Don libre */}
          {settings.partenaires_don_libre_text && (
            <div className="mt-8 text-center">
              <Card className="inline-block border-0 shadow-card">
                <CardContent className="px-8 py-5 text-sm text-muted-foreground">
                  <HighlightAmounts text={settings.partenaires_don_libre_text} />
                </CardContent>
              </Card>
            </div>
          )}
        </section>
      )}

      {/* Déduction fiscale */}
      <section className="bg-gradient-hero text-brand-foreground py-14">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-accent-red">
              <Percent className="h-12 w-12" />
            </div>
            <div>
              <h2 className="font-display text-2xl md:text-3xl font-bold mb-2">Le saviez-vous ?</h2>
              <p className="text-lg opacity-90 leading-relaxed">
                Le donateur peut bénéficier d'une <strong>déduction fiscale de 60%</strong> sur le montant de son don. Un partenariat avantageux pour vous comme pour nous !
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-16 text-center max-w-2xl">
        <h2 className="font-display text-2xl font-bold text-brand mb-3">{settings.partenaires_cta_title}</h2>
        <p className="text-muted-foreground mb-6">
          {settings.partenaires_cta_text}
        </p>
        {visibility['contact'] && (
          <Button asChild size="lg" className="bg-accent-red text-accent-red-foreground hover:bg-accent-red/90 shadow-glow">
            <Link to="/contact">Nous contacter <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        )}
      </section>
    </div>
  );
}

function HighlightAmounts({ text }: { text: string }) {
  const parts = text.split(/(\d[\d\s]*€)/)
  return (
    <>
      {parts.map((part, i) =>
        /\d[\d\s]*€/.test(part)
          ? <span key={i} className="font-bold text-accent-red">{part}</span>
          : part
      )}
    </>
  )
}
