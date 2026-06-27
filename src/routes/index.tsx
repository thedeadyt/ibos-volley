import { createFileRoute, Link } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { ArrowRight, Calendar, Trophy, Users, ShoppingBag, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import heroImg from "@/assets/hero-volley.jpg";
import teamImg from "@/assets/team-celebration.jpg";
import ballImg from "@/assets/volley-ball.jpg";
import trainingImg from "@/assets/training.jpg";
import { getDb } from "@/server/db";
import type { RowDataPacket } from "mysql2";
import { usePageVisibility } from "@/context/page-visibility";
import { useSiteSettings } from "@/context/site-settings";

const newsImages = { team: teamImg, training: trainingImg, ball: ballImg } as const;

const getHomeFn = createServerFn({ method: "GET" }).handler(async () => {
  const db = getDb();
  const [highlights, teams, news, partners, products] = await Promise.all([
    db.execute<RowDataPacket[]>("SELECT * FROM a_la_une ORDER BY id LIMIT 4"),
    db.execute<RowDataPacket[]>("SELECT * FROM equipes ORDER BY sort_order, id"),
    db.execute<RowDataPacket[]>("SELECT * FROM actualites ORDER BY date DESC LIMIT 3"),
    db.execute<RowDataPacket[]>("SELECT * FROM partenaires ORDER BY id LIMIT 6"),
    db.execute<RowDataPacket[]>("SELECT * FROM produits ORDER BY id LIMIT 4"),
  ]);
  const fmt = (rows: any[]) => rows.map(r => ({
    ...r,
    date: r.date ? (r.date instanceof Date ? r.date.toISOString().split('T')[0] : String(r.date).split('T')[0]) : undefined,
  }));
  return {
    highlights: highlights[0] as any[],
    teams: teams[0] as any[],
    news: fmt(news[0] as any[]),
    partners: partners[0] as any[],
    products: products[0] as any[],
  };
});

export const Route = createFileRoute("/")({
  loader: () => getHomeFn(),
  head: () => {
    const siteUrl = import.meta.env.VITE_SITE_URL || 'https://ibosvolley.fr'
    const faqs = [
      { q: 'Où se trouve le club Ibos Volley ?', a: 'Ibos Volley est situé au Gymnase Municipal, 65420 Ibos, dans les Hautes-Pyrénées (département 65), à proximité de Tarbes.' },
      { q: 'À quel âge peut-on commencer le volley-ball à Ibos Volley ?', a: 'Ibos Volley accueille les enfants dès le baby-volley, ainsi que des équipes juniors, cadets, minimes, seniors et loisirs. Il n\'y a pas d\'âge minimum strict : le club s\'adresse à tous les âges.' },
      { q: 'Quel est le niveau de compétition d\'Ibos Volley ?', a: 'L\'équipe première féminine d\'Ibos Volley évolue en Pré-Nationale pour la saison 2025-2026. Le club participe également aux championnats départementaux des Hautes-Pyrénées (65) et des Pyrénées-Atlantiques (64).' },
      { q: 'Comment rejoindre Ibos Volley ou s\'inscrire ?', a: 'Pour rejoindre Ibos Volley, contactez le club par email à ibosvolley@laposte.net, ou via le formulaire de contact sur le site. Les entraînements ont lieu du lundi au vendredi de 17h à 21h et le samedi de 9h à 18h.' },
      { q: 'Comment devenir partenaire ou sponsor d\'Ibos Volley ?', a: 'Ibos Volley propose plusieurs formules de partenariat (panneau publicitaire, flocage maillots, don libre). Les dons ouvrent droit à une déduction fiscale de 60% (loi Coluche). Contactez le club pour en savoir plus.' },
      { q: 'Combien de licenciés compte Ibos Volley ?', a: 'Ibos Volley compte 145 licenciés pour la saison 2025-2026. C\'est un club familial qui propose des équipes pour tous les niveaux, du loisir à la compétition régionale.' },
    ]
    return {
      meta: [
        { title: 'Ibos Volley — Club de volley-ball à Ibos, Hautes-Pyrénées (65)' },
        { name: 'description', content: 'Ibos Volley, club familial de 145 licenciés à Ibos (65420). Équipe 1 féminine en Pré-Nationale, baby-volley, juniors, seniors, loisirs. Championnats 65 & 64. Rejoignez-nous !' },
        { name: 'keywords', content: 'Ibos Volley, club volley-ball Ibos, volley-ball Hautes-Pyrénées, club volley 65, volleyball Tarbes, club sportif Ibos 65420, Pré-Nationale volley féminin' },
        { property: 'og:title', content: 'Ibos Volley — Club de volley-ball à Ibos (65)' },
        { property: 'og:description', content: 'Club familial de 145 licenciés. Équipe 1 féminine en Pré-Nationale. Baby-volley, juniors, seniors, loisirs. Saison 2025-2026.' },
        { property: 'og:url', content: siteUrl },
        { property: 'og:type', content: 'website' },
      ],
      links: [
        { rel: 'canonical', href: siteUrl },
      ],
      scripts: [
        {
          type: 'application/ld+json',
          children: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: faqs.map(({ q, a }) => ({
              '@type': 'Question',
              name: q,
              acceptedAnswer: { '@type': 'Answer', text: a },
            })),
          }),
        },
      ],
    }
  },
  component: Index,
});

function Index() {
  const { highlights, teams, news, partners, products } = Route.useLoaderData();
  const visibility = usePageVisibility();
  const settings = useSiteSettings();
  const autoplay = useRef(Autoplay({ delay: 3500, stopOnInteraction: true }));
  const [teamsApi, setTeamsApi] = useState<CarouselApi>();

  return (
    <>
      {/* HERO */}
      <section className="relative min-h-[88vh] flex items-center overflow-hidden">
        <img src={heroImg} alt="Joueur de volley en pleine action" width={1920} height={1080} className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-brand/95 via-brand/80 to-brand/30" />
        <div className="container relative mx-auto px-4 py-20 z-10">
          <div className="max-w-2xl text-brand-foreground animate-fade-up">
            {settings.hero_badge && (
              <Badge className="bg-accent-red text-accent-red-foreground border-0 mb-5 px-3 py-1 text-xs uppercase tracking-widest">{settings.hero_badge}</Badge>
            )}
            <h1 className="font-display text-5xl md:text-7xl font-bold leading-[0.95] mb-6">
              {settings.hero_title} {settings.hero_title_accent && <span className="text-accent-red">{settings.hero_title_accent}</span>}
            </h1>
            <p className="text-lg md:text-xl opacity-90 mb-8 max-w-xl leading-relaxed">
              {settings.hero_subtitle}
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-accent-red text-accent-red-foreground hover:bg-accent-red/90 shadow-glow text-base h-12 px-7">
                <Link to="/equipes">Découvrir les équipes <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="bg-transparent border-brand-foreground/40 text-brand-foreground hover:bg-brand-foreground hover:text-brand text-base h-12 px-7">
                <Link to="/contact">Nous rejoindre</Link>
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-6 mt-12 max-w-md">
              {[
                { n: settings.hero_stat1_value, l: settings.hero_stat1_label },
                { n: settings.hero_stat2_value, l: settings.hero_stat2_label },
                { n: settings.hero_stat3_value, l: settings.hero_stat3_label },
              ].filter(s => s.n || s.l).map((s, i) => (
                <div key={i}>
                  <div className="font-display text-3xl md:text-4xl font-bold text-accent-red">{s.n}</div>
                  <div className="text-xs uppercase tracking-wider opacity-80 mt-1">{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* À LA UNE */}
      {visibility['a-la-une'] && highlights.length > 0 && (
        <section className="py-20 bg-secondary">
          <div className="container mx-auto px-4">
            <SectionHeader icon={Sparkles} eyebrow="À la une" title="Les infos du moment" link="/a-la-une" linkLabel="Tout voir" />
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4 mt-10">
              {highlights.map((h: any) => (
                <Card key={h.id} className="group overflow-hidden border-0 shadow-card hover:shadow-elegant transition-smooth hover:-translate-y-1">
                  <div className={`h-1.5 ${h.color === "red" ? "bg-accent-red" : "bg-brand"}`} />
                  <CardContent className="p-6">
                    <Badge variant="outline" className={`mb-3 ${h.color === "red" ? "border-accent-red text-accent-red" : "border-brand text-brand"}`}>{h.tag}</Badge>
                    <h3 className="font-display text-lg font-semibold leading-snug mb-2">{h.title}</h3>
                    <p className="text-sm text-muted-foreground">{h.subtitle}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ÉQUIPES */}
      {visibility['equipes'] && teams.length > 0 && (
        <section className="py-20">
          <div className="container mx-auto px-4">
            <SectionHeader icon={Users} eyebrow="Nos équipes" title="Du loisir à la compétition" link="/equipes" linkLabel="Toutes les équipes" />
            <div className="relative mt-10">
              <Carousel
                setApi={setTeamsApi}
                opts={{ loop: true, align: 'start' }}
                plugins={[autoplay.current]}
                className="w-full"
              >
                <CarouselContent className="-ml-6">
                  {teams.map((t: any) => (
                    <CarouselItem key={t.id} className="pl-6 basis-full md:basis-1/2 lg:basis-1/3">
                      <Card className="group overflow-hidden border-0 shadow-card hover:shadow-elegant transition-smooth h-full">
                        <div className="aspect-[4/3] overflow-hidden bg-brand">
                          <img src={t.image_url || teamImg} alt={t.name} loading="lazy" className="h-full w-full object-cover transition-bounce group-hover:scale-110" />
                        </div>
                        <CardContent className="p-6">
                          <Badge className="bg-brand text-brand-foreground mb-3">{t.category}</Badge>
                          <h3 className="font-display text-xl font-semibold mb-1">{t.name}</h3>
                          <p className="text-sm text-muted-foreground">Coach {t.coach} — {t.days}</p>
                        </CardContent>
                      </Card>
                    </CarouselItem>
                  ))}
                </CarouselContent>
              </Carousel>
              <button
                onClick={() => teamsApi?.scrollPrev()}
                aria-label="Équipe précédente"
                className="absolute -left-5 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-background border border-border shadow-card hover:bg-brand hover:text-brand-foreground hover:border-brand transition-smooth"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => teamsApi?.scrollNext()}
                aria-label="Équipe suivante"
                className="absolute -right-5 top-1/2 -translate-y-1/2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-background border border-border shadow-card hover:bg-brand hover:text-brand-foreground hover:border-brand transition-smooth"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ACTUALITÉS */}
      {visibility['actualites'] && news.length > 0 && (
        <section className="py-20 bg-secondary">
          <div className="container mx-auto px-4">
            <SectionHeader icon={Calendar} eyebrow="Actualités" title="Les dernières news du club" link="/actualites" linkLabel="Toutes les actus" />
            <div className="grid gap-6 md:grid-cols-3 mt-10">
              {news.map((n: any) => (
                <Card key={n.id} className="group overflow-hidden border-0 shadow-card hover:shadow-elegant transition-smooth hover:-translate-y-1">
                  <div className="aspect-video overflow-hidden">
                    <img src={n.image_url || newsImages[n.image_type as keyof typeof newsImages] || ballImg} alt={n.title} loading="lazy" className="h-full w-full object-cover transition-bounce group-hover:scale-110" />
                  </div>
                  <CardContent className="p-6">
                    <p className="text-xs uppercase tracking-wider text-accent-red font-semibold mb-2">{n.date}</p>
                    <h3 className="font-display text-lg font-semibold leading-snug mb-2">{n.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">{n.excerpt}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* PARTENAIRES */}
      {visibility['partenaires'] && partners.length > 0 && (
        <section className="py-20">
          <div className="container mx-auto px-4">
            <SectionHeader icon={Trophy} eyebrow="Partenaires" title="Ils nous font confiance" link="/partenaires" linkLabel="Voir tous" />
            <div className="grid gap-4 grid-cols-2 md:grid-cols-3 lg:grid-cols-6 mt-10">
              {partners.map((p: any) => (
                <a key={p.id} href={p.url || '#'} target="_blank" rel="noopener noreferrer"
                  className="aspect-square flex items-center justify-center rounded-xl border border-border bg-card p-4 transition-smooth hover:shadow-card hover:border-brand hover:-translate-y-0.5 overflow-hidden">
                  {p.image_url
                    ? <img src={p.image_url} alt={p.name} className="max-h-full max-w-full object-contain" />
                    : <span className="font-display text-sm md:text-base font-semibold text-center text-brand">{p.name}</span>}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* BOUTIQUE */}
      {visibility['boutique'] && products.length > 0 && (
        <section className="py-20 bg-secondary">
          <div className="container mx-auto px-4">
            <SectionHeader icon={ShoppingBag} eyebrow="Boutique" title="Aux couleurs du club" link="/boutique" linkLabel="Toute la boutique" />
            <div className="grid gap-5 grid-cols-2 lg:grid-cols-4 mt-10">
              {products.map((p: any) => (
                <Card key={p.id} className="group overflow-hidden border-0 shadow-card hover:shadow-elegant transition-smooth">
                  <div className="aspect-square bg-gradient-to-br from-brand/10 to-accent-red/10 flex items-center justify-center overflow-hidden">
                    <img src={p.image_url || ballImg} alt={p.name} loading="lazy" className="h-full w-full object-cover opacity-90 transition-bounce group-hover:scale-110" />
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold mb-1 text-sm">{p.name}</h3>
                    <p className="font-display text-lg text-accent-red font-bold">{p.price} €</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-20 bg-gradient-hero text-brand-foreground">
        <div className="container mx-auto px-4 text-center">
          <h2 className="font-display text-4xl md:text-5xl font-bold mb-4">Prêt à smasher avec nous ?</h2>
          <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">Rejoignez Ibos Volley et vivez votre passion du volley dans un club familial, soudé et ambitieux.</p>
          <Button asChild size="lg" className="bg-accent-red text-accent-red-foreground hover:bg-accent-red/90 shadow-glow text-base h-12 px-8">
            <Link to="/contact">Contactez-nous <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>
    </>
  );
}

function SectionHeader({ icon: Icon, eyebrow, title, link, linkLabel }: { icon: typeof Sparkles; eyebrow: string; title: string; link: string; linkLabel: string }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
      <div>
        <div className="flex items-center gap-2 text-accent-red mb-2">
          <Icon className="h-4 w-4" />
          <span className="text-xs font-bold uppercase tracking-widest">{eyebrow}</span>
        </div>
        <h2 className="font-display text-3xl md:text-4xl font-bold text-brand">{title}</h2>
      </div>
      <Link to={link} className="text-sm font-semibold text-brand hover:text-accent-red transition-smooth flex items-center gap-1">
        {linkLabel} <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
