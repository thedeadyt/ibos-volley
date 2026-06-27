import { createFileRoute } from "@tanstack/react-router";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { User, Calendar, MapPin, ExternalLink, Navigation } from "lucide-react";
import { getEquipesFn } from "@/server/fns/equipes";
import { getLieuxFn, lieuUrls } from "@/server/fns/lieux";
import { getCategoriesEquipeFn } from "@/server/fns/categories-equipe";
import { getSiteSettingsFn } from "@/server/fns/settings";
import { useState } from "react";

export const Route = createFileRoute("/equipes")({
  loader: async () => {
    const [teams, lieux, categories, siteSettings] = await Promise.all([getEquipesFn(), getLieuxFn(), getCategoriesEquipeFn(), getSiteSettingsFn()])
    return { teams, lieux, categories, siteSettings }
  },
  head: () => ({
    meta: [
      { title: "Nos équipes — Ibos Volley | Club volley-ball Ibos (65)" },
      { name: "description", content: "Toutes les équipes d'Ibos Volley : Pré-Nationale féminine, Seniors, Juniors, Cadets, Minimes, baby-volley, loisirs. Entraînements à Ibos (65420). Rejoignez l'aventure !" },
      { name: "keywords", content: "équipes volley Ibos, baby-volley Ibos, volley seniors Hautes-Pyrénées, volley juniors 65, entraînement volley Ibos, club volley familial" },
      { property: "og:title", content: "Nos équipes — Ibos Volley" },
      { property: "og:description", content: "Du baby-volley à la Pré-Nationale. Trouvez votre équipe à Ibos Volley." },
      { property: "og:url", content: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/equipes` },
    ],
    links: [
      { rel: "canonical", href: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/equipes` },
    ],
  }),
  component: EquipesPage,
});

function EquipesPage() {
  const { teams, lieux, categories, siteSettings } = Route.useLoaderData()
  const [filter, setFilter] = useState<string>("Toutes");
  const filtered = filter === "Toutes" ? teams : teams.filter((t) => t.category === filter);

  return (
    <div>
      <PageHero eyebrow="Nos équipes" title="Trouvez votre place" subtitle="Du loisir à la compétition régionale, nos équipes accueillent tous les niveaux et toutes les générations." />

      {siteSettings.inscription_fede_url && (
        <div className="bg-brand/5 border-b border-brand/10">
          <div className="container mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-sm text-foreground/80">Prêt à rejoindre le club ? Inscrivez-vous directement sur le site de la fédération.</p>
            <a
              href={siteSettings.inscription_fede_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 shrink-0 px-4 py-2 rounded-lg bg-brand text-brand-foreground text-sm font-semibold hover:bg-brand/90 transition-smooth"
            >
              S'inscrire sur la fédération
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}

      <section className="container mx-auto px-4 py-16">
        <div className="flex flex-wrap gap-2 mb-8 justify-center">
          {(["Toutes", ...categories.map((c: { name: string }) => c.name)]).map((cat: string) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-smooth ${
                filter === cat ? "bg-brand text-brand-foreground shadow-card" : "bg-secondary text-foreground hover:bg-brand/10"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <Accordion type="multiple" className="max-w-4xl mx-auto space-y-3">
          {filtered.map((t) => (
            <AccordionItem key={t.id} value={String(t.id)} className="border-0 rounded-xl bg-card shadow-card overflow-hidden">
              <AccordionTrigger className="px-6 py-5 hover:no-underline group hover:bg-secondary/50 transition-smooth">
                <div className="flex items-center gap-4 flex-1 text-left">
                  <Badge className="bg-brand text-brand-foreground shrink-0">{t.category}</Badge>
                  <div>
                    <h3 className="font-display text-lg font-semibold text-brand">{t.name}</h3>
                    {t.horaires.length > 0 && (
                      <p className="text-sm text-muted-foreground">
                        {t.horaires.map(h => `${h.jour} · ${h.heure}`).join('  /  ')}
                      </p>
                    )}
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-6 pb-6 pt-2">
                <div className="grid md:grid-cols-2 gap-6 pt-4 border-t border-border">
                  <div className="space-y-3">
                    <p className="text-foreground/80 leading-relaxed">{t.description}</p>
                    {t.calendar_url && (
                      <a
                        href={t.calendar_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm font-semibold text-accent-red hover:text-accent-red/80 transition-smooth"
                      >
                        <Calendar className="h-4 w-4" />
                        Voir le calendrier
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <div className="space-y-3 text-sm">
                    <InfoRow icon={User} label="Coach" value={t.coach} />
                    {t.horaires.map((h, i) => (
                      <InfoRow
                        key={i}
                        icon={Calendar}
                        label={h.jour}
                        value={`${h.heure}${h.lieu ? ' — ' + h.lieu : ''}`}
                      />
                    ))}
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {lieux.length > 0 && (
        <section className="container mx-auto px-4 pb-16 max-w-4xl">
          <h2 className="font-display text-2xl font-bold text-brand mb-6 text-center">Nos gymnases</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {lieux.map((g) => {
              const urls = lieuUrls(g)
              return (
                <div key={g.id} className="rounded-xl bg-card shadow-card overflow-hidden">
                  {urls.embed_url && (
                    <iframe
                      src={urls.embed_url}
                      className="w-full h-52 border-0"
                      loading="lazy"
                      title={g.name}
                    />
                  )}
                  <div className="px-4 py-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-display font-semibold text-brand text-sm">{g.name}</div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {g.address}
                        </div>
                      </div>
                      {urls.map_url && (
                        <a href={urls.map_url} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-brand shrink-0">
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    {urls.directions_url && (
                      <a href={urls.directions_url} target="_blank" rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 w-full py-2 rounded-lg bg-accent-red text-accent-red-foreground text-sm font-semibold hover:bg-accent-red/90 transition-smooth">
                        <Navigation className="h-4 w-4" />
                        Itinéraire
                      </a>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: typeof User; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className="font-medium">{value}</div>
      </div>
    </div>
  );
}

export function PageHero({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle: string }) {
  return (
    <section className="relative bg-gradient-hero text-brand-foreground py-20 md:py-28 overflow-hidden">
      <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 20% 50%, white 1px, transparent 1px)", backgroundSize: "30px 30px" }} />
      <div className="container relative mx-auto px-4 text-center">
        <div className="text-xs font-bold uppercase tracking-[0.3em] text-accent-red mb-4">{eyebrow}</div>
        <h1 className="font-display text-4xl md:text-6xl font-bold mb-4">{title}</h1>
        <p className="text-lg opacity-90 max-w-2xl mx-auto">{subtitle}</p>
      </div>
    </section>
  );
}
