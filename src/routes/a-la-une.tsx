import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Trophy, Sparkles, AlertCircle } from "lucide-react";
import { getAlaUneFn } from "@/server/fns/alune";
import { PageHero } from "./equipes";

export const Route = createFileRoute("/a-la-une")({
  loader: () => getAlaUneFn(),
  head: () => ({
    meta: [
      { title: "À la une — Ibos Volley | Infos & Résultats" },
      { name: "description", content: "L'essentiel d'Ibos Volley en un coup d'œil : prochains matchs, tournois, inscriptions, résultats et temps forts du club de volley-ball d'Ibos (65)." },
      { name: "keywords", content: "à la une Ibos Volley, matchs volley Ibos, calendrier volley 65, résultats Ibos Volley, infos club volley Hautes-Pyrénées" },
      { property: "og:title", content: "À la une — Ibos Volley" },
      { property: "og:description", content: "Les infos essentielles d'Ibos Volley : matchs, tournois, inscriptions, résultats." },
      { property: "og:url", content: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/a-la-une` },
    ],
    links: [
      { rel: "canonical", href: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/a-la-une` },
    ],
  }),
  component: ALaUnePage,
});

const iconForTag: Record<string, typeof Sparkles> = {
  "Prochain match": Trophy,
  "Tournoi": Sparkles,
  "Inscriptions": AlertCircle,
  "Résultats": Calendar,
};

function ALaUnePage() {
  const highlights = Route.useLoaderData()
  return (
    <div>
      <PageHero eyebrow="À la une" title="Les temps forts du club" subtitle="Tout ce qui compte cette semaine et les semaines à venir : matchs, événements, résultats et annonces officielles." />

      <section className="container mx-auto px-4 py-16">
        <div className="grid gap-6 md:grid-cols-2 max-w-5xl mx-auto">
          {highlights.map((h, i) => {
            const Icon = iconForTag[h.tag] ?? Sparkles;
            const featured = i === 0;
            return (
              <Card key={h.id} className={`group overflow-hidden border-0 shadow-card hover:shadow-elegant transition-smooth hover:-translate-y-1 ${featured ? "md:col-span-2 bg-gradient-hero text-brand-foreground" : ""}`}>
                <div className={`h-1.5 ${h.color === "red" ? "bg-accent-red" : "bg-brand"}`} />
                <CardContent className={`p-8 ${featured ? "md:p-12" : ""}`}>
                  <div className="flex items-start gap-5">
                    <div className={`flex h-14 w-14 items-center justify-center rounded-xl shrink-0 ${featured ? "bg-accent-red text-accent-red-foreground" : h.color === "red" ? "bg-accent-red/10 text-accent-red" : "bg-brand/10 text-brand"}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <Badge className={`mb-3 ${featured ? "bg-accent-red text-accent-red-foreground border-0" : h.color === "red" ? "bg-accent-red/10 text-accent-red border-0" : "bg-brand/10 text-brand border-0"}`}>{h.tag}</Badge>
                      <h2 className={`font-display font-bold mb-2 leading-tight ${featured ? "text-3xl md:text-4xl" : "text-xl"}`}>{h.title}</h2>
                      <p className={`${featured ? "text-base opacity-90" : "text-sm text-muted-foreground"}`}>{h.subtitle}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
