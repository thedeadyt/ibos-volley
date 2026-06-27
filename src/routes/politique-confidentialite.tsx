import { createFileRoute } from "@tanstack/react-router";
import { PageHero } from "./equipes";

export const Route = createFileRoute("/politique-confidentialite")({
  head: () => ({
    meta: [
      { title: "Politique de confidentialité — Ibos Volley" },
      { name: "description", content: "Politique de confidentialité et protection des données personnelles — Ibos Volley, Ibos (65420)." },
      { name: "robots", content: "noindex, follow" },
    ],
    links: [
      { rel: "canonical", href: `${import.meta.env.VITE_SITE_URL || "https://ibosvolley.fr"}/politique-confidentialite` },
    ],
  }),
  component: PolitiqueConfidentialitePage,
});

function PolitiqueConfidentialitePage() {
  return (
    <div>
      <PageHero eyebrow="RGPD" title="Politique de confidentialité" subtitle="Comment nous traitons vos données personnelles" />
      <section className="container mx-auto px-4 py-16 max-w-3xl">
        <div className="space-y-10">

          <Section title="1. Responsable du traitement">
            <p><strong>Ibos Volley</strong> — Association loi 1901<br />
            Gymnase Pierre Comet, 12 Rue de la Halle, 65420 Ibos<br />
            Contact : <a href="mailto:ibosvolley@laposte.net" className="text-brand hover:text-accent-red">ibosvolley@laposte.net</a></p>
          </Section>

          <Section title="2. Données collectées">
            <p>Ibos Volley collecte uniquement les données que vous nous transmettez volontairement :</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li><strong>Formulaire de contact</strong> : prénom, nom, email, téléphone (optionnel), sujet et message.</li>
              <li><strong>Inscription au club</strong> : données transmises directement au secrétariat (non gérées via ce site).</li>
            </ul>
            <p className="mt-2">Ce site ne collecte <strong>aucune donnée de navigation</strong>, n'utilise <strong>aucun cookie de traçage</strong> et n'intègre <strong>aucun outil d'analyse statistique tiers</strong> (Google Analytics, etc.).</p>
          </Section>

          <Section title="3. Finalités du traitement">
            <p>Les données du formulaire de contact sont utilisées exclusivement pour :</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li>Répondre à votre demande ou question</li>
              <li>Vous fournir les informations demandées sur le club</li>
            </ul>
          </Section>

          <Section title="4. Base légale">
            <p>Le traitement de vos données repose sur votre <strong>consentement explicite</strong> lors de l'envoi du formulaire de contact (article 6.1.a du RGPD).</p>
          </Section>

          <Section title="5. Durée de conservation">
            <p>Les messages reçus via le formulaire de contact sont conservés pendant <strong>12 mois</strong> maximum, puis supprimés.</p>
          </Section>

          <Section title="6. Destinataires des données">
            <p>Vos données ne sont <strong>jamais vendues, louées ou cédées</strong> à des tiers. Elles sont accessibles uniquement aux membres du bureau d'Ibos Volley chargés des communications.</p>
          </Section>

          <Section title="7. Cookies">
            <p>Ce site utilise uniquement des <strong>cookies techniques strictement nécessaires</strong> au fonctionnement (session de navigation). Aucun cookie publicitaire ou de traçage n'est déposé.</p>
            <p className="mt-2">Vous pouvez configurer votre navigateur pour refuser les cookies, mais certaines fonctionnalités du site pourraient être affectées.</p>
          </Section>

          <Section title="8. Vos droits">
            <p>Conformément au RGPD et à la loi Informatique et Libertés, vous disposez des droits suivants sur vos données :</p>
            <ul className="list-disc pl-5 space-y-1 mt-2">
              <li><strong>Droit d'accès</strong> : obtenir une copie de vos données</li>
              <li><strong>Droit de rectification</strong> : corriger des données inexactes</li>
              <li><strong>Droit à l'effacement</strong> : demander la suppression de vos données</li>
              <li><strong>Droit d'opposition</strong> : vous opposer au traitement</li>
              <li><strong>Droit à la portabilité</strong> : recevoir vos données dans un format structuré</li>
            </ul>
            <p className="mt-2">Pour exercer ces droits, contactez-nous à <a href="mailto:ibosvolley@laposte.net" className="text-brand hover:text-accent-red">ibosvolley@laposte.net</a>. Vous pouvez également introduire une réclamation auprès de la <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer" className="text-brand hover:text-accent-red">CNIL</a>.</p>
          </Section>

          <Section title="9. Sécurité">
            <p>Ibos Volley met en œuvre les mesures techniques et organisationnelles appropriées pour protéger vos données contre tout accès non autorisé, perte ou divulgation (chiffrement HTTPS, accès restreint).</p>
          </Section>

          <Section title="10. Mise à jour">
            <p>Cette politique peut être mise à jour à tout moment. La date de dernière mise à jour est le <strong>21 avril 2025</strong>.</p>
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
