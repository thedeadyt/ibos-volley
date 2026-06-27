import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "./equipes";

export const Route = createFileRoute("/mentions-legales")({
  head: () => ({
    meta: [
      { title: "Mentions légales — Ibos Volley" },
      { name: "description", content: "Mentions légales du site ibosvolley.fr — éditeur, hébergeur, propriété intellectuelle." },
      { name: "robots", content: "noindex, follow" },
    ],
    links: [
      { rel: "canonical", href: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/mentions-legales` },
    ],
  }),
  component: MentionsLegalesPage,
});

function MentionsLegalesPage() {
  return (
    <div>
      <PageHero eyebrow="Légal" title="Mentions légales" subtitle="Informations légales relatives au site ibosvolley.fr" />
      <section className="container mx-auto px-4 py-16 max-w-3xl">
        <div className="prose prose-lg max-w-none space-y-10">

          <Section title="1. Éditeur du site">
            <p><strong>Ibos Volley</strong><br />
            Association loi 1901<br />
            Gymnase Pierre Comet, 12 Rue de la Halle, 65420 Ibos<br />
            Email : <a href="mailto:ibosvolley@laposte.net" className="text-brand hover:text-accent-red">ibosvolley@laposte.net</a></p>
          </Section>

          <Section title="2. Directeur de la publication">
            <p>Le directeur de la publication est le président en exercice de l'association Ibos Volley.</p>
          </Section>

          <Section title="3. Hébergement">
            <p>Ce site est hébergé sur un serveur privé.<br />
            Pour toute demande relative à l'hébergement, contactez-nous à l'adresse email ci-dessus.</p>
          </Section>

          <Section title="4. Propriété intellectuelle">
            <p>L'ensemble du contenu de ce site (textes, images, logos, vidéos) est la propriété exclusive d'Ibos Volley, sauf mention contraire. Toute reproduction, distribution ou utilisation sans autorisation préalable est interdite.</p>
            <p>Le logo <strong>FFVolley</strong> (Fédération Française de Volley-Ball) est la propriété de la FFVB. Son utilisation sur ce site est effectuée dans le cadre de l'affiliation du club.</p>
          </Section>

          <Section title="5. Responsabilité">
            <p>Ibos Volley s'efforce de maintenir les informations publiées sur ce site à jour et exactes. Toutefois, le club ne saurait être tenu responsable des erreurs, omissions ou résultats qui pourraient être obtenus par un usage inapproprié de ces informations.</p>
          </Section>

          <Section title="6. Liens hypertextes">
            <p>Ce site peut contenir des liens vers des sites tiers. Ibos Volley n'exerce aucun contrôle sur ces sites et décline toute responsabilité quant à leur contenu.</p>
          </Section>

          <Section title="7. Droit applicable">
            <p>Le présent site est soumis au droit français. En cas de litige, les tribunaux français seront seuls compétents.</p>
          </Section>

        </div>
      </section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-display text-xl font-bold text-brand mb-3">{title}</h2>
      <div className="text-foreground/80 leading-relaxed space-y-2">{children}</div>
    </div>
  );
}
