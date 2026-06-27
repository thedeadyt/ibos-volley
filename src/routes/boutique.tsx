import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShoppingCart } from "lucide-react";
import { getProduitsFn } from "@/server/fns/boutique";
import { PageHero } from "./equipes";
import ballImg from "@/assets/volley-ball.jpg";

export const Route = createFileRoute("/boutique")({
  loader: () => getProduitsFn(),
  head: () => ({
    meta: [
      { title: "Boutique officielle — Ibos Volley | Maillots & Équipements" },
      { name: "description", content: "Boutique officielle Ibos Volley : maillots, shorts, sweats et accessoires aux couleurs du club. Équipez-vous et soutenez le club de volley-ball d'Ibos (65420)." },
      { name: "keywords", content: "boutique volley Ibos, maillot Ibos Volley, équipement volley-ball 65, goodies club volley Hautes-Pyrénées, supporter Ibos Volley" },
      { property: "og:title", content: "Boutique — Ibos Volley" },
      { property: "og:description", content: "Maillots, sweats, accessoires : portez fièrement les couleurs d'Ibos Volley." },
      { property: "og:url", content: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/boutique` },
    ],
    links: [
      { rel: "canonical", href: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/boutique` },
    ],
  }),
  component: BoutiquePage,
});

function BoutiquePage() {
  const products = Route.useLoaderData()
  return (
    <div>
      <PageHero eyebrow="Boutique" title="Aux couleurs du club" subtitle="Maillots officiels, équipements et goodies : portez fièrement les couleurs d'Ibos Volley." />

      <section className="container mx-auto px-4 py-16">
        <div className="grid gap-6 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 max-w-6xl mx-auto">
          {products.map((p) => (
            <Card key={p.id} className="group overflow-hidden border-0 shadow-card hover:shadow-elegant transition-smooth hover:-translate-y-1">
              <div className="aspect-square bg-gradient-to-br from-brand/10 to-accent-red/10 overflow-hidden">
                <img src={p.image_url || ballImg} alt={p.name} loading="lazy" className="h-full w-full object-cover opacity-90 transition-bounce group-hover:scale-110" />
              </div>
              <CardContent className="p-4">
                <h3 className="font-semibold text-sm mb-1 line-clamp-1">{p.name}</h3>
                <p className="text-xs text-muted-foreground mb-3 line-clamp-2 min-h-[2rem]">{p.description}</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xl text-accent-red font-bold">{p.price} €</span>
                  <Button size="sm" className="bg-brand text-brand-foreground hover:bg-brand/90 h-9 w-9 p-0">
                    <ShoppingCart className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
