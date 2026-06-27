import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { getActualitesFn } from "@/server/fns/actualites";
import { PageHero } from "./equipes";
import teamImg from "@/assets/team-celebration.jpg";
import trainingImg from "@/assets/training.jpg";
import ballImg from "@/assets/volley-ball.jpg";

export const Route = createFileRoute("/actualites")({
  loader: () => getActualitesFn(),
  head: () => ({
    meta: [
      { title: "Actualités — Ibos Volley | Résultats & Événements" },
      { name: "description", content: "Suivez les actualités d'Ibos Volley : résultats de matchs, calendrier des tournois, événements du club, inscriptions. Club de volley-ball à Ibos (65420)." },
      { name: "keywords", content: "actualités volley Ibos, résultats volley Hautes-Pyrénées, news Ibos Volley, tournoi volley 65, événements club volley Ibos" },
      { property: "og:title", content: "Actualités — Ibos Volley" },
      { property: "og:description", content: "Résultats, matchs, tournois, événements : toute la vie d'Ibos Volley." },
      { property: "og:url", content: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/actualites` },
    ],
    links: [
      { rel: "canonical", href: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/actualites` },
    ],
  }),
  component: ActualitesPage,
});

const images = { team: teamImg, training: trainingImg, ball: ballImg } as const;

function ActualitesPage() {
  const news = Route.useLoaderData()
  return (
    <div>
      <PageHero eyebrow="Actualités" title="La vie du club" subtitle="Résultats, événements, nouveautés : retrouvez ici toutes les news qui font le quotidien d'Ibos Volley." />

      <section className="container mx-auto px-4 py-16">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
          {news.map((n) => (
            <Card key={n.id} className="group overflow-hidden border-0 shadow-card hover:shadow-elegant transition-smooth hover:-translate-y-1 flex flex-col">
              <div className="aspect-video overflow-hidden">
                <img src={n.image_url || images[n.image_type as keyof typeof images]} alt={n.title} loading="lazy" className="h-full w-full object-cover transition-bounce group-hover:scale-110" />
              </div>
              <CardContent className="p-6 flex flex-col flex-1">
                <p className="text-xs uppercase tracking-wider text-accent-red font-bold mb-2">{String(n.date).split('T')[0]}</p>
                <h3 className="font-display text-xl font-semibold leading-snug mb-3">{n.title}</h3>
                <p className="text-sm text-muted-foreground mb-5 flex-1">{n.excerpt}</p>
                <Button variant="ghost" className="self-start text-brand hover:text-accent-red hover:bg-transparent p-0 h-auto font-semibold">
                  Lire plus <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
